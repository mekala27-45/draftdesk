import { parseThread } from "../src/parse.ts";
import { summarizeThread } from "../src/summary.ts";
import { classifyIntent } from "../src/intent.ts";
import { generateDraft } from "../src/draft.ts";
import { privateMarkers } from "../src/redact.ts";
import { safetyCheck } from "../src/facts.ts";
import { ApprovalQueue } from "../src/queue.ts";
import { SAMPLE_THREAD, SAMPLE_OTHER_THREAD } from "../src/desk.ts";

function example(id,subject,name,body) {
  const sender = name+' <'+id+'@example.com>';
  const owner = 'Ajay Mekala <ajay@example.com>';
  return ['Thread: '+id,'Subject: '+subject,'Owner: '+owner,'Participants: '+owner+', '+sender,
    '---','From: '+sender,'Date: 2026-12-18',body].join('\n');
}

export const examples = [
  SAMPLE_THREAD.replace('. The amount','.\nThe amount').replace('. Could you','.\nCould you'),
  example('planning','Planning session time','Daniel Ross',
    'Can we schedule a meeting on Tuesday?\nA 30 minute time slot in the morning works for the planning review.\nPlease confirm once the invite is ready.'),
  example('exports','Export failed twice','Priya Nair',
    'The nightly export failed again and the report is late.\nWe are frustrated with the second outage this week.\nPlease tell me when the fix lands.')
];
const decoy = SAMPLE_OTHER_THREAD.replaceAll('Priya Nair','Sal Perez').replaceAll('priya@','sal@');
const all = [...examples,decoy].map(text=>parseThread(text));
function normalized(value) {
  const compact = value.toLowerCase().replace(/\s/g,'');
  if (/^\$\d{1,3}(,\d{3})+(\.\d+)?$/.test(compact)) return compact.replaceAll(',','');
  return compact;
}
function markers(text) {
  return [...privateMarkers(text).filter(item=>item.kind!=='amount').map(item=>item.marker),
    ...(text.match(/[+-]?\$\s?[+-]?\d+(?:,\d+)*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:dollars|usd)\b/gi) ?? [])];
}

export class Review {
  #queue;
  #entry;
  #base;
  #text;
  #payload;
  #blocked = 0;
  #revision = 0;
  constructor(index) {
    this.thread = all[index];
    this.summary = summarizeThread(this.thread);
    this.intent = classifyIntent(this.thread);
    this.restore('friendly');
  }
  get text() { return this.#text; }
  get tone() { return this.#base.tone; }
  get status() { return this.#entry?.status ?? 'editing'; }
  get blocked() { return this.#blocked; }
  get revision() { return this.#revision; }
  get payload() { return this.#payload; }
  get audit() { return this.#entry?.audit.slice() ?? []; }

  restore(tone=this.tone) {
    this.#base = generateDraft(this.thread,this.summary,this.intent,{tone});
    this.edit(this.#base.body);
  }
  edit(value) {
    this.#text = value;
    this.#revision++;
    this.#queue = new ApprovalQueue();
    this.#entry = undefined;
    this.#payload = undefined;
  }
  check() {
    const source = this.thread.messages.map(m=>m.body).join('\n');
    const allowed = new Set(markers(source).map(normalized));
    const facts = [...new Set(markers(this.text))];
    const missing = facts.filter(m=>!allowed.has(normalized(m)));
    // Original claim records are only valid for unchanged text. For edits,
    // check the complete body for structured facts and cross-thread mentions.
    const edited = this.text !== this.#base.body;
    const draft = {...this.#base,body:this.text,claims:edited?[]:this.#base.claims};
    const safety = safetyCheck(draft,this.thread,all);
    const reasons = [];
    if (!this.text.trim()) reasons.push('Write a reply before requesting approval.');
    if (missing.length) reasons.push('Missing from this thread: '+missing.join(', '));
    if (safety.leakage.length || /northwind|bluefin|internal-only/i.test(this.text)) {
      reasons.push('This draft includes a name or marker from another thread.');
    }
    if (safety.factCheck.unsupportedCount) reasons.push('The source does not support the generated wording.');
    return {draft,safety,edited,facts,reasons,ok:!reasons.length && safety.passed};
  }
  enqueue() {
    const {draft,safety,ok} = this.check();
    if (this.status!=='editing' || !ok) throw Error('Review the draft before queueing it.');
    this.#entry = this.#queue.enqueue(draft,safety);
  }
  approve(name) {
    if (this.status!=='pending' || name.trim().length<2) throw Error('Queue first and enter a reviewer name.');
    this.#queue.approve(this.#base.id,name);
  }
  dispatch() {
    try {
      if (this.#entry?.draft.body !== this.text) throw Error('Queue and approve this version first.');
      this.#payload = this.#queue.dispatch(this.#base.id);
      return this.#payload;
    } catch {
      this.#blocked++;
      throw Error(this.#payload?'Already prepared.':'Blocked. This version needs a named approval.');
    }
  }
}

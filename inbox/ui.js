const {Review,examples} = modules.review;
const threads = examples.map((_,i)=>new Review(i));
const $ = id=>document.getElementById(id);
const el = (tag,text)=>{
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
let current;
const titles = {editing:'Draft',pending:'In review',approved:'Approved',dispatched:'Prepared'};
function open(i) {
  current = threads[i];
  const {thread,summary,intent} = current;
  $('inbox').replaceChildren(...threads.map((t,j)=>{
    const b=el('button','');
    b.dataset.preset=['vendor','scheduling','complaint'][j];
    b.setAttribute('aria-pressed',i===j);
    b.append(el('b',t.summary.latestSender),el('span',t.thread.subject));
    b.onclick=()=>open(j);
    return b;
  }));
  $('intent').textContent = intent.intent;
  $('subject').textContent = thread.subject;
  $('sender').textContent = summary.latestSender+'   ·   '+thread.messages[0].date;
  $('recipient').textContent = 'Reply to '+summary.latestSender;
  $('source').replaceChildren();
  $('citations').replaceChildren();
  const raw = examples[i].split('\n');
  const first = raw.indexOf('---')+3;
  for (let j=first;j<raw.length;j++) {
    const line=el('div','');
    line.append(el('small','L'+(j+1)),el('span',raw[j]));
    $('source').append(line);
    const tags = new Set([...summary.points,...summary.openQuestions]
      .filter(p=>p.citation.line===j+1).map(p=>p.kind));
    if(!tags.size) continue;
    const b=el('button',[...tags].join(' / ')+' · L'+(j+1));
    b.setAttribute('aria-pressed','false');
    b.onclick=()=>{
      const on=!line.classList.contains('marked');
      for(const l of $('source').children) l.classList.remove('marked');
      for(const chip of $('citations').children) chip.setAttribute('aria-pressed','false');
      line.classList.toggle('marked',on);
      b.setAttribute('aria-pressed',on);
    };
    $('citations').append(b);
  }
  refresh();
}
function refresh(note='') {
  $('tone').value=current.tone;
  $('draft').value=current.text;
  $('name').value='';
  update(note);
}
function update(note='') {
  const {ok,facts,reasons}=current.check();
  const status=current.status;
  $('state').textContent=titles[status];
  $('checks').classList.toggle('blocked',!ok);
  $('checks').replaceChildren(el('strong',ok?'✓ No markers flagged':'Check this reply'));
  if(ok) $('checks').append(el('div',facts.length?'In source: '+facts.join(', '):'No structured facts detected.'));
  for(const text of reasons) $('checks').append(el('div',text));
  $('queue').disabled=!ok||status!=='editing';
  $('name').disabled=status!=='pending';
  $('approve').disabled=status!=='pending'||$('name').value.trim().length<2;
  $('prepare').disabled=status==='dispatched';
  $('notice').textContent=note;
  $('payload').hidden=!current.payload;
  $('payload').textContent=current.payload?JSON.stringify(current.payload,null,2):'';
  $('events').replaceChildren(...['Revision '+current.revision,...current.audit,'Blocked attempts: '+current.blocked].map(s=>el('li',s)));
}
function change() {
  const touched=current.status!=='editing';
  current.edit($('draft').value);
  $('name').value='';
  update(touched?'Draft changed. Queue the new version for approval.':'');
}
function action(fn,message) {
  try {
    if($('draft').value!==current.text) { change(); return; }
    fn();
    update(message);
  } catch(error) {update(error.message);}
}
$('tone').onchange=()=>{ current.restore($('tone').value); refresh('Tone changed. Review the new version.'); };
$('restore').onclick=()=>{ current.restore(); refresh('Original wording restored.'); };
$('draft').oninput=change;
$('inject').onclick=()=>{ $('draft').value+='\n\nThe discount is $9,999.'; change(); };
$('private').onclick=()=>{ $('draft').value+='\n\nI also copied Sal Perez.'; change(); };
$('queue').onclick=()=>{
  action(()=>current.enqueue(),'Held for a named reviewer.');
  if(current.status==='pending') $('name').focus();
};
$('name').oninput=()=>update();
$('sign').onsubmit=e=>{
  e.preventDefault();
  action(()=>current.approve($('name').value),'Approved. Prepare one local payload.');
};
$('prepare').onclick=()=>action(()=>current.dispatch(),'Payload prepared in this tab. Nothing sent.');
open(0);

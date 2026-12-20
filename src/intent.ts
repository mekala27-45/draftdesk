import type { Intent, IntentResult, Thread } from "./models.ts";
import { latestInbound } from "./parse.ts";

const RULES: { intent: Intent; weight: number; patterns: RegExp[] }[] = [
  { intent: "complaint", weight: 5, patterns: [/\bunhappy\b/i, /\bfrustrated\b/i, /\bcomplaint\b/i, /\boutage\b/i, /\bbroken\b/i, /\brefund\b/i, /\bdisappointed\b/i, /\bescalat/i] },
  { intent: "scheduling", weight: 4, patterns: [/\bschedule\b/i, /\breschedule\b/i, /\bmeeting\b/i, /\bcalendar\b/i, /\bavailability\b/i, /\btime slot\b/i, /\binvite\b/i, /\bcall at\b/i] },
  { intent: "approval", weight: 6, patterns: [/\bapprove\b/i, /\bapproval\b/i, /\bsign off\b/i, /\bauthori[sz]e\b/i, /\bpermission\b/i, /\bgo ahead\b/i] },
  { intent: "introduction", weight: 4, patterns: [/\bintroduc/i, /\bconnecting you\b/i, /\bmeet [A-Z]/, /\bpleased to connect\b/i] },
  { intent: "follow_up", weight: 4, patterns: [/\bfollowing up\b/i, /\bfollow up\b/i, /\bchecking in\b/i, /\breminder\b/i, /\bany update\b/i, /\bbumping\b/i] },
  { intent: "status_update", weight: 3, patterns: [/\bstatus update\b/i, /\bcompleted\b/i, /\bshipped\b/i, /\bfinished\b/i, /\bprogress\b/i, /\bmilestone\b/i, /\bdeployed\b/i] },
  { intent: "request", weight: 3, patterns: [/\bplease\b/i, /\bcould you\b/i, /\bcan you\b/i, /\bwould you\b/i, /\bneed you to\b/i, /\bsend me\b/i, /\bshare the\b/i, /\bprovide\b/i] },
  { intent: "question", weight: 2, patterns: [/\?/, /^\s*(what|when|where|why|how|who|is|are|do|does|did)\b/im] },
];

export function classifyIntent(thread: Thread): IntentResult {
  const message = latestInbound(thread);
  const text = thread.subject + "\n" + message.body;
  let best: IntentResult = { intent: "other", confidence: 0.35, signals: [], sourceMessageIndex: message.index };
  let bestScore = 0;
  for (const rule of RULES) {
    const signals: string[] = [];
    let score = 0;
    for (const pattern of rule.patterns) {
      const match = text.match(pattern);
      if (match) {
        score += rule.weight;
        signals.push(match[0].toLowerCase());
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = {
        intent: rule.intent,
        confidence: Math.min(0.98, 0.55 + score * 0.06),
        signals,
        sourceMessageIndex: message.index,
      };
    }
  }
  return best;
}

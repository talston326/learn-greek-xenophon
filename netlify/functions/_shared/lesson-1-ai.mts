import bank from '../../../content/lesson-1-translations.json' with {type:'json'};

// An additive view of published content. Never writes or replaces lesson content.
export function withLessonOneAI(activities:any, enabled:boolean) {
  if (!enabled || !activities || typeof activities !== 'object') return activities;
  const output={...activities};
  for (const [kind, additions] of Object.entries(bank.activities)) {
    const activity=activities[kind];
    if (!activity || !Array.isArray(activity.questions)) continue;
    const ids=new Set(activity.questions.map((q:any)=>q.id));
    const extra=additions.filter(q=>!ids.has(q.id));
    output[kind]={...activity, authoritative:true,
      questions:[...activity.questions,...extra], translationRevision:bank.revision+'-rough-v2'};
    if(kind==='topic-practice') output[kind].translationPerDirection=2;
    if(kind==='lesson-quiz') {
      output[kind].revision=activity.revision || bank.revision;
      output[kind].requireAllAnswers=true;
    }
  }
  return output;
}

export function publicActivities(activities:any) {
  if(!activities || typeof activities!=='object')return activities;
  return Object.fromEntries(Object.entries(activities).map(([kind,activity]:[string,any])=>[kind,
    Array.isArray(activity?.questions) ? {...activity,questions:activity.questions.map((q:any)=>{
      if(q.type!=='translation')return q;
      const {greek,english,...publicQuestion}=q;return publicQuestion;
    })}:activity]));
}

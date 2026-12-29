import catalog from "../../../achievement-catalog.js";
import type pg from "pg";
import { translationPracticePolicy } from "./translation-practice-policy.mts";

const unit = ["letters", "letters-practice", "letters-matching", "diphthongs", "diphthongs-practice", "consonants", "consonants-practice"];
const practice = new Set(["grammar-exercises", "grammar-mode-practice", "translation-practice",
  "topic-practice", "vocab-practice", "vocab-flashcards", "grammar-flashcards", "translation", "parsing", "vocabulary-set"]);

// Only the activities with no existing server receipt use the award outbox.
// Keep these separate from exercise/quiz gates and from grade records.
export function localReceipt(row:any) {
  if (!row || typeof row.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(row.id)) return null;
  const kind = row.kind;
  const base = {id:row.id,kind};
  if (kind === "mastery" && unit.includes(row.section)) return {...base,section:row.section,mastered:true,title:"Unit 0 mastery"};
  if (kind === "quick" && row.total === 3) return {...base,title:"Quick Drills"};
  if (kind === "principal" && row.total === 5) return {...base,title:"Principal Parts practice"};
  if (kind === "refresher" && row.total === 24) return {...base,title:"Module I refresher"};
  if (kind === "unit" && unit.includes(row.section)) {
    const drill = row.section.endsWith("-practice") || row.section === "letters-matching";
    if (!drill && !row.mastered) return null;
    return {...base,section:row.section,coin:drill,mastered:row.mastered === true,title:"Unit 0 · "+row.section.replaceAll("-"," ")};
  }
  if (kind === "words" && Array.isArray(row.words) && row.words.length && row.words.length <= 100 &&
    row.words.every((v:any)=>typeof v === "string" && v.length <= 300 && /[\u0370-\u03FF\u1F00-\u1FFF]/u.test(v))) {
    return {...base,words:row.words,title:"Vocabulary review"};
  }
  return null;
}

export async function saveReceipts(client:pg.Client,user:string,course:string,receipts:any[]) {
  if (!receipts.length) return;
  await client.query(`INSERT INTO public.activity_events(id,user_id,course_id,event_type,title,metadata)
    SELECT (r->>'id')::uuid,$1,$2,'review_completed',r->>'title',
      jsonb_build_object('kind','awards-v1','receipt',r - 'title' - 'id')
    FROM jsonb_array_elements($3::jsonb) r ON CONFLICT (id) DO NOTHING`,[user,course,JSON.stringify(receipts)]);
}

// Old rounds without an attempt key have one completed event per round. A
// re-opened translation attempt retains its original ID across page loads.
export function summarizeAwards(events:any[], reviews:any[], readings:any[], lessons:any[], mock=false, seedMetrics = {}) {
  const coins = new Set<string>(), words = new Map<string,string>(), sections = new Set<string>();
  const dates:Record<string,string> = {};
  let exam:string|undefined;
  function word(raw:string,when:string) {
    const key = raw.trim().normalize("NFC");
    if (key && (!words.has(key) || words.get(key)! > when)) words.set(key,when);
  }
  for (const r of reviews) word(r.lemma,r.at);
  for (const e of events) {
    if (e.seed) continue; // Illustrative feed entries aren't extra attempts.
    if (e.receipt) {
      const r = e.receipt;
      if ((r.kind === "unit" || r.kind === "mastery") && r.mastered && unit.includes(r.section)) {
        sections.add(r.section);
        if (sections.size === unit.length) dates["first-steps"] ||= e.at;
      }
      if (r.kind === "quick" || r.kind === "principal" || r.kind === "refresher" || (r.kind === "unit" && r.coin)) coins.add(e.id);
      if (r.kind === "words") for (const w of r.words) word(w,e.at);
      continue;
    }
    if (e.type === "module-exam" && e.lesson === "lesson-12" && e.revision === "module-1-exam-v1" && e.passed === "true") exam ||= e.at;
    if (!practice.has(e.type) || e.round === "incomplete") continue;
    const policy = translationPracticePolicy(e.lesson);
    if (e.type === "translation-practice" && !policy) continue;
    coins.add([e.lesson,e.type,e.attempt || e.round || e.id].join("/"));
    if (policy && ((e.type === "translation-practice" && (e.revision === policy.practiceRevision ||
        (policy.previousPracticeRevision && e.revision === policy.previousPracticeRevision))) ||
        (e.type === "grammar-exercises" && e.revision === policy.legacyRevision))) dates["first-translation"] ||= e.at;
  }
  const done = new Map<string,string>(lessons.map(r=>[r.slug,r.at]));
  if (done.has("intro-1")) dates["first-steps"] ||= done.get("intro-1")!;
  if (done.has("lesson-1")) dates["first-lesson"] = done.get("lesson-1")!;
  if (words.size >= 100) dates["one-hundred-words-mastered"] = [...words.values()].sort()[99];
  if (readings.length >= 24) dates["reader-of-greek"] = readings[23].at;
  const fullTranslation = !!dates["first-translation"];
  const mockMedals = mock ? catalog.mockMedalCredit(seedMetrics) : null;
  if (mockMedals) {
    const completed = [...done].filter(([slug,at]) => at && (slug === "lesson-1" || translationPracticePolicy(slug)))
      .sort((a,b) => a[1].localeCompare(b[1]));
    const translation = completed.find(([slug]) => slug !== "lesson-1")?.[1];
    if (translation && (!dates["first-translation"] || translation < dates["first-translation"])) dates["first-translation"] = translation;
    if (completed.length >= 24 && mockMedals.readings >= 24) dates["reader-of-greek"] ||= completed[23][1];
  }
  const silver = ["wisdom","courage","self-control","justice"];
  silver.forEach((slug,i)=>{
    const times = Array.from({length:12},(_,j)=>done.get("lesson-"+(i*12+j+1)));
    if (!i && !mock) times.push(exam);
    if (times.every(Boolean)) dates[slug] = times.sort().at(-1)!;
  });
  if (silver.every(s=>dates[s])) dates["student-of-socrates"] = silver.map(s=>dates[s]).sort().at(-1)!;
  // The read-only enrollment snapshot preceded this release. Never infer coins
  // for lessons completed after it, or count the simulated feed entries twice.
  const baseline = mock ? catalog.mockDrachmas(lessons
    .filter(l => l.at && Date.parse(l.at) <= Date.parse("2026-12-29T00:09:11Z"))
    .map(l => l.slug)) : 0;
  return {...(mockMedals ? {mockMedals} : {}),
    practiceSessions:coins.size + baseline, vocabularyMastered:words.size, readingsSubmitted:readings.length,
    unitSections:done.has("intro-1") ? unit.length : sections.size, fullTranslation, moduleOneExamPassed:!!exam,
    completedLessons:[...done.keys()], earnedAtBySlug:dates};
}

export async function rosterAwards(client:pg.Client,users:string[],course:string) {
  const {rows} = await client.query(`
    SELECT member.uid,
      (SELECT e.metadata->'progressMetrics' FROM public.activity_events e WHERE e.user_id=member.uid AND e.course_id=$2
        AND e.metadata->>'seed_key'='xenophon-awards-v1' AND e.metadata ? 'progressMetrics'
        AND e.occurred_at <= '2026-12-29T00:09:11Z'
        AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=member.uid AND role_id='student')
        AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=member.uid AND role_id<>'student')
        ORDER BY e.occurred_at DESC LIMIT 1) AS mock_metrics,
      (SELECT json_agg(t ORDER BY t.at) FROM (
        SELECT id,occurred_at AS at,metadata->>'seed_key' AS seed,metadata->>'activityType' AS type,metadata->>'lessonSlug' AS lesson,
          metadata->>'activityRevision' AS revision,metadata->>'passed' AS passed,
          metadata->>'answerAttemptId' AS attempt,metadata->>'practiceRound' AS round,
          CASE WHEN metadata->>'kind'='awards-v1' THEN metadata->'receipt' END AS receipt
        FROM public.activity_events WHERE user_id=member.uid AND course_id=$2
        AND (metadata ? 'activityType' OR metadata->>'kind'='awards-v1')
      ) t) AS events,
      (SELECT json_agg(t) FROM (
        SELECT v.lemma, r.last_reviewed_at AS at FROM public.flashcard_reviews r
        JOIN public.vocabulary_items v ON r.vocabulary_item_id=v.id
        WHERE r.user_id=member.uid AND r.course_id=$2 AND r.confidence_level>=4
      ) t) AS reviews,
      (SELECT json_agg(t ORDER BY t.at) FROM (
        SELECT DISTINCT r.lesson_slug,r.submitted_at AS at FROM public.user_reading_translations r
        JOIN public.lessons l ON l.slug=r.lesson_slug JOIN public.modules m ON m.id=l.module_id
        WHERE m.course_id=$2 AND r.user_id=member.uid AND l.slug ~ '^lesson-([1-9]|[1-3][0-9]|4[0-8])$'
      ) t) AS readings,
      (SELECT json_agg(t) FROM (
        SELECT l.slug,p.completed_at AS at FROM public.lesson_progress p
        JOIN public.lessons l ON l.id=p.lesson_id JOIN public.modules m ON m.id=l.module_id
        WHERE p.user_id=member.uid AND m.course_id=$2 AND p.status='completed'
      ) t) AS lessons
    FROM unnest($1::uuid[]) AS member(uid)`,[users,course]);
  return new Map(rows.map(data=>[data.uid,summarizeAwards(data.events||[], data.reviews||[], data.readings||[], data.lessons||[],!!data.mock_metrics,data.mock_metrics || {})]));
}

export async function readAwards(client:pg.Client,user:string,course:string) {
  return (await rosterAwards(client,[user],course)).get(user)!;
}

import {gradeTranslation,TRANSLATION_INSTRUCTIONS} from './translation-rubric.mts';
export const LIST_INSTRUCTIONS=TRANSLATION_INSTRUCTIONS.replace(
 'For practice/grammar wrong answers, provide a useful hint without revealing a full model answer. For quiz, explain the error after submission.',
 'For this translation exercise, explain an incorrect answer in one short sentence of at most 25 words. The server supplies a corrected reference translation. For a correct answer, use only Correct.'
);
export function gradeListTranslation(question:any,answer:string,evaluation:any){
 const result=gradeTranslation(question,answer,evaluation);
 const explanation=result.breathingErrors.length?'Add or correct the rough breathing shown below.':result.spellingCorrections.length?'Check the spelling and grammatical form.':result.feedback;
 const firstSentence=explanation.trim().match(/^.*?[.!?](?:\s|$)/u)?.[0].trim() || explanation.trim();
 const concise=firstSentence.split(/\s+/u).length<=25?firstSentence:'The translation does not fully match the sentence. Compare the corrected translation below.';
 return {...result,feedback:result.passed?'Correct':concise,
  ...(!result.passed?{correctedTranslation:question.direction==='english-greek'?question.greek:question.english}:{})};
}

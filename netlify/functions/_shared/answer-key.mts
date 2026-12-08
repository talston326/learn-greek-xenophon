import {gradeTranslation} from './translation-rubric.mts';
// Conservative matches only: keep word order, negation, iota subscripts,
// diaeresis, and internal punctuation. Alternatives go to AI for judgment.
export function quickTranslation(question:any,answer:string) {
  const plain=(s:string)=>s.normalize('NFC').trim().toLowerCase().replace(/\s+/gu,' ').replace(/\.$/u,'');
  if(question.direction==='greek-english') {
    if(plain(answer)!==plain(question.english))return null;
    return gradeTranslation(question,answer,{meaningCorrect:true,feedback:'',correctedGreek:''});
  }
  if(question.direction!=='english-greek' || /[^\p{Script=Greek}\p{M}\s.,]/u.test(answer))return null;
  const compare=(s:string)=>plain(s.normalize('NFD').replace(/[\u0300\u0301\u0342\u0313\u0314]/gu,'')).replace(/ς/gu,'σ');
  if(compare(answer)!==compare(question.greek))return null;
  return gradeTranslation(question,answer,{meaningCorrect:true,feedback:'',correctedGreek:question.greek});
}

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank,retiredSeedBank,QUESTION_PROFILE,isCurrentGeneratedQuestion,difficultyGuide,questionPrompt} from './questions.mjs';

test('the revised bank offers a broad, fresh textbook reserve before PhD levels',()=>{
 for(let level=0;level<=2;level++){
  const questions=bank.filter(q=>q.level===level);
  assert.equal(questions.length,20);
  assert.ok(new Set(questions.map(q=>q.category)).size>=8);
 }
 assert.equal(retiredSeedBank.length,40);
 assert.ok(retiredSeedBank.every(q=>q.level<3&&!bank.includes(q)));
 assert.equal(new Set(bank.map(q=>q.correct.toLowerCase())).size,bank.length);
 for(const q of bank){assert.equal(q.wrong.length,3);assert.equal(new Set([q.correct,...q.wrong]).size,4)}
});

test('legacy early AI reserves cannot bypass the new difficulty guide',()=>{
 for(let level=0;level<=2;level++){
  assert.equal(isCurrentGeneratedQuestion({level}),false);
  assert.equal(isCurrentGeneratedQuestion({level,difficultyProfile:QUESTION_PROFILE}),true);
 }
 for(let level=3;level<=6;level++)assert.equal(isCurrentGeneratedQuestion({level}),true);
 const prompt=questionPrompt([{fact:'retired fact',question:'retired question',correct:'retired answer'}]);
 assert.equal(difficultyGuide.length,7);
 assert.match(prompt,/first substantial difficulty jump/);
 assert.match(prompt,/general textbook knowledge/);
 assert.match(prompt,/retired fact/);
});

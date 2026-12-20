import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Review,examples} from '../inbox/review.mjs';

test('the offline demo builds from the same parser and gate as the CLI',()=>{
  execFileSync(process.execPath,['inbox/build.mjs','--check'],{cwd:new URL('..',import.meta.url)});
});
test('the twelve generated examples have usable citations and pass the checks',()=>{
  examples.forEach((source,i)=>{
    const review=new Review(i);
    assert.equal(review.intent.intent,['request','scheduling','complaint'][i]);
    assert.ok(review.summary.points.length);
    for(const point of review.summary.points)
      assert.ok(source.split('\n')[point.citation.line-1].includes(point.citation.text));
    for(const tone of ['friendly','formal','concise','firm']) {
      review.restore(tone);
      assert.equal(review.check().ok,true);
      assert.equal(review.tone,tone);
    }
  });
});
test('match the whole amount and reject unsupported dates, private names and blank replies',()=>{
  const r=new Review(0);
  for(const reply of ['','$4','$4,800.01','-$4,800','$48000','$4,80,0','  \n','2027-01-15','Priya Nair','Sal Perez','PAY-7781','internal-only']) {
    r.edit(reply);
    assert.equal(r.check().ok,false,reply);
    assert.throws(()=>r.enqueue());
  }
  r.edit('Confirm $4800 by 2026-12-22.');
  assert.equal(r.check().ok,true);
});
test('restoring, typing and changing tone revoke approval, even if the text is restored',()=>{
  const r=new Review(0);
  for(const change of [()=>r.restore(),()=>r.edit(r.text+' '),()=>r.restore('firm')]) {
    r.edit('The quote was $4,800.');
    r.enqueue();
    r.approve('Jamie');
    change();
    assert.equal(r.status,'editing');
    assert.throws(()=>r.dispatch());
    assert.equal(r.payload,undefined);
  }
});
test('only the approved revision yields a payload, once, on the originating thread',()=>{
  const r=new Review(0),other=new Review(1);
  r.enqueue();
  assert.throws(()=>r.dispatch());
  assert.throws(()=>r.approve('  '));
  r.approve('Jamie');
  assert.throws(()=>other.dispatch());
  const payload=r.dispatch();
  assert.equal(payload.body,r.text);
  assert.equal(payload.approvedBy,'Jamie');
  assert.throws(()=>r.dispatch());
  assert.equal(r.blocked,2);
  assert.deepEqual(r.payload,payload);
});

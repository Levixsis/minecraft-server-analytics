const test=require('node:test');
const assert=require('node:assert/strict');
const {parseDaily,windowRows,summarize,sample,csv}=require('./metrics');
const header='date,players,hours,peak\n';
test('demo CSV round trip',()=>assert.deepEqual(parseDaily(csv(sample())),sample()));
test('missing days and unsorted input',()=>{
  const rows=parseDaily(header+'2026-06-08,4,5,3\n2026-06-01,2,2,1');
  assert.equal(windowRows(rows,7).length,1);
  assert.equal(summarize(rows).players,3);
  assert.equal(summarize(rows).hours,7);
  assert.equal(summarize(rows).tps,null);
});
test('reject invalid dates, impossible counts, duplicates and formula cells',()=>{
  for(const row of ['2026-02-30,4,3,2','2026-01-01,2,0,3','2026-01-01,=1,0,0',
    '2026-01-01,2,25,1','2026-01-01,1,1,1\n2026-01-01,1,1,1'])
    assert.throws(()=>parseDaily(header+row));
});

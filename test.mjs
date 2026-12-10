import test from 'node:test';
import assert from 'node:assert/strict';
import {schedule,readData,reviewDate,score,calendar} from './plan.mjs';
const date = n => new Date(2026,0,5+n,12);
const data = readData(null,+date(0));
test('26 Wochen mit 3/2/2, Tag 183, Freigabe und Beschwerden', () => {
  for (let week=0; week<26; week++) {
    const plans = Array.from({length:7},(_,i)=>schedule(data,date(week*7+i),true,false));
    assert.equal(plans.filter(p=>p.strength).length,3);
    assert.equal(plans.filter(p=>p.strength===false).length,2);
    assert.equal(plans.filter(p=>!p.items.length).length,2);
    for (const plan of plans) assert.equal(plan.week,week+1);
  }
  assert.equal(schedule(data,date(182),true,false).items.length,0);
  assert.equal(schedule(data,date(0),false,false).strength,false);
  assert.equal(schedule(data,date(0),true,true).items.length,0);
});
test('adaptive Belastung, Ober- und Untergrenze, getrennte Trainingsarten', () => {
  for (const [rating,level,want] of [[2,20,22],[6,20,20],[9,20,17],[10,15,15],[1,40,40]]) {
    const history = {...data,logs:[{strength:true,rating,level},{strength:false,rating:8,level:19}]};
    assert.equal(schedule(history,date(154),true,false).level,want);
    assert.equal(schedule(history,date(154),false,false).level,16);
  }
});
test('alte Daten, defekte Einträge und Sprachwerte', () => {
  const valid = {...data,logs:[{strength:false,rating:4,level:null,date:date(0).toISOString()}]};
  assert.deepEqual(readData(JSON.stringify(valid)),valid);
  for (const raw of ['{','null','{}',JSON.stringify({...data,logs:[null]})]) assert.throws(()=>readData(raw));
  for (let i=1;i<=10;i++) assert.equal(score(String(i)),i);
  assert.equal(score(' Fünf.'),5);
  for (const invalid of ['0','11','fünf sechs','weiter']) assert.equal(score(invalid),0);
});
test('Kalender, lokale Uhrzeit und Monatsende', () => {
  const file=calendar(data.start,date(0));
  assert.match(file,/COUNT=182/);
  assert.equal(file.match(/BEGIN:VALARM/g).length,2);
  assert.match(file,/20260705T184500/);
  assert.equal(reviewDate(new Date(2025,7,31)).getDate(),28);
});
test('Krafttage enthalten vier Kraftstationen und steigern bei guter Verträglichkeit auf zwei Runden',()=>{
  const experienced = {...data,logs:Array.from({length:4},()=>({strength:true,rating:6,level:20}))};
  for (const day of [14,16,18]) {
    const plan = schedule(experienced,date(day),true,false);
    assert.equal(plan.rounds,2);
    assert.equal(plan.items.length,10);
    assert.deepEqual(plan.items.slice(1,5),plan.items.slice(5,9));
    assert(plan.items.some(([move])=>move==='press'));
    assert.equal(schedule(data,date(day),true,false).rounds,1);
    assert.equal(schedule(experienced,date(day),false,false).strength,false);
    assert.deepEqual(schedule(experienced,date(day),true,true).items,[]);
  }
});


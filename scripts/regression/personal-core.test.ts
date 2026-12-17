import assert from 'node:assert/strict';
import { birthInfo,natal,calendar,recommend,today,shiftDay,firstDay,lastDay } from '../../shared/core';
import { readTable } from '../../shared/core/tarot';
import { pineCardScenes } from '../../lib/divination/pine-card-scenes';
import copy from '../../shared/core/daily-personal-copy.json';

const fixtures = [
  [1994,5,12,8,0,undefined,'甲戌 己巳 戊戌 丙辰',1,'天机','极旺'],
  [2000,2,29,23,59,undefined,'庚辰 戊寅 丁巳 壬子',2,'太阳、巨门','中和偏弱'],
  [1988,8,8,14,20,116.4,'戊辰 庚申 乙未 癸未',0,'七杀','中和偏弱'],
  [2024,2,4,16,25,undefined,'癸卯 乙丑 戊戌 庚申',5,'天机','中和偏旺'],
  [2024,2,4,16,29,undefined,'甲辰 丙寅 戊戌 庚申',5,'天机','偏旺'],
  [1992,6,4,14,5,undefined,'壬申 乙巳 辛亥 乙未',11,'太阳','身弱'],
  [1994,5,12,16,0,undefined,'甲戌 己巳 戊戌 庚申',9,'天机、巨门','偏旺'],
] as const;
const date='2026-12-17';
const profiles=fixtures.map(([year,month,day,clockHour,clockMinute,lon,pillars,ming,stars,strength])=>{
  const info=birthInfo({year,month,day,clockHour,clockMinute},'female',lon);
  const {chart,profile:p}=natal(info);
  assert(p);
  assert.equal(p.pillars.join(' '),pillars);
  assert.deepEqual(chart.lunarInfo.fourPillars,p.pillars);
  assert.equal(chart.palaces.length,12);
  assert.equal(new Set(chart.palaces.map(x=>x.branch)).size,12);
  assert.equal(chart.mingGongBranch,ming);
  assert.equal(p.stars.join('、'),stars);
  assert.equal(p.strength,strength);
  assert.equal(Object.values(p.counts).reduce((a,b)=>a+b),8);
  assert.notEqual(p.use,p.like);
  const a=recommend(p,date),b=recommend(p,shiftDay(date,1));
  assert.deepEqual(a,recommend(p,date));
  assert.notEqual(a.color,b.color);
  assert.notEqual(a.focus,b.focus);
  assert.notDeepEqual(a.actions,b.actions);
  console.log(pillars,p.palace,p.strength,p.use,p.like,[a,b].map(x=>[x.date,x.color,x.number,x.direction,x.focus,x.actions[0]]));
  return p;
});
const [a,b]=profiles.map(p=>recommend(p,date));
assert.deepEqual([a.color,a.number,a.direction,a.focus],['雾灰蓝','1 · 6','正北','命宫']);
assert.deepEqual([b.color,b.number,b.direction,b.focus],['竹青','3 · 8','正东','兄弟']);
assert.notDeepEqual(a.actions,b.actions);
assert.deepEqual(profiles[0].counts,{木:1,火:2,土:5,金:0,水:0});
assert.equal(a.transforms.禄,'天机');
assert.equal(calendar('2024-02-10').lunar,'正月初一');
assert.equal(calendar('2024-02-04').term,'立春');
assert.equal(calendar('2023-03-25').lunar,'闰二月初四');
for(const d of [firstDay,lastDay])assert(calendar(d).term);
assert.equal(today(Date.parse('2026-12-16T16:00:00Z')),date);
assert.equal(shiftDay('2024-02-28',1),'2024-02-29');
assert.throws(()=>calendar('2023-02-29'));
assert.throws(()=>calendar('2100-01-01'));
const raw={year:2024,month:2,day:4,clockHour:23,clockMinute:59};
assert.equal(birthInfo(raw,'male').day,5);
assert.throws(()=>birthInfo({...raw,clockHour:24},'male'));
assert.throws(()=>birthInfo({...raw,day:31},'male'));
const partial=natal(birthInfo(raw,'female',undefined,true));
assert(!partial.profile&&!partial.chart.lunarInfo.fourPillars);
assert.deepEqual(partial.partial,['交节待定','交节待定','戊戌']);
const terms=new Set<string>(),palaces=new Set<string>(),elements=new Set<string>();
for(const p of profiles)for(let i=0;i<365;i++){
  const d=shiftDay('2026-01-01',i);
  const g=recommend(p,d);
  assert.equal(g.actions.length,3);
  assert(g.actions.every(Boolean)&&g.tips.every(Boolean)&&g.reasons.every(Boolean));
  assert(!/undefined|NaN/.test(JSON.stringify(g)));
  const visible=[...g.actions,...g.reasons,g.notice,g.less,...g.tips].join(' ');
  assert(!/命宫宫|仅供娱乐|不代表|免责|按首项选事|特殊格局未判|阴干用第二色|\{\w+\}/.test(visible),visible);
  if(p.borrowed)assert(g.reasons.join('').includes('借对宫'));
  assert(g.reasons.some(r=>r.includes(g.color)&&r.includes(g.direction)));
  assert(g.reasons.some(r=>r.includes('日干')&&r.includes('日支')));
  terms.add(g.term);palaces.add(g.focus);elements.add(g.element);
}
assert.equal(elements.size,5);assert.equal(terms.size,24);assert.equal(palaces.size,12);
for(let i=0;i<78;i++)for(const reversed of [true,false]){
  const row=readTable({spread:'one',cards:[{index:i,reversed}]}).rows[0];
  assert(row.symbol&&row.symbol===pineCardScenes[i]);
}
const changed=structuredClone(copy);
changed.elements.水.colors.swatches[1].name='替换测试';
assert.equal(recommend(profiles[0],date,changed).color,'替换测试');
console.log('PASS 7 fixtures, 365 days,',terms.size,'terms,',palaces.size,'palaces,',elements.size,'elements, time boundaries, 156 tarot faces, copy injection');

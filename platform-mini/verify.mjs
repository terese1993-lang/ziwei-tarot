import fs from 'node:fs';
import path from 'node:path';
import {outputs,idPath,ids,load} from './runtime.mjs';
import {createRequire} from 'node:module';
const {require:loadTs}=createRequire(import.meta.url)('tsx/cjs/api');
const core=loadTs('../shared/core/index.ts',import.meta.url);
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const tap=i=>({currentTarget:{dataset:{i}}});
const change=(field,value)=>({currentTarget:{dataset:{field}},detail:{value}});
function tapRendered(page,handler,choice=0){
  function walk(node){
    if(!node||typeof node!=='object') return [];
    return [node,...(node.children||[]).flatMap(walk)];
  }
  const node=walk(page.tree()).filter(n=>n.attr?.bindtap===handler)[choice];
  assert(node&&!node.attr.disabled,'Missing active control '+handler);
  const dataset=Object.fromEntries(Object.entries(node.attr).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5),v]));
  page[node.attr.bindtap]({currentTarget:{dataset}});
}
for(const red of [false]){
  const platform=red?'xiaohongshu':'wechat', dir=path.join(outputs,platform,'miniprogram');
  const page=id=>load(dir,id,red);
  const home=page('home');
  assert.equal(home.data.entries.length,3);
  assert(home.data.day.ganzhi && home.data.date);
  assert(JSON.stringify(home.tree()).includes('/chart/index?view=daily'));
  const files=ids.map(id=>idPath(id));
  for(const base of files){
    const tpl=fs.readFileSync(path.join(dir,base+(red?'.xhsml':'.wxml')),'utf8');
    assert(!/<(?:input|textarea|web-view|editor)\b|https?:\/\//i.test(tpl));
    const raw=fs.readFileSync(path.join(dir,base+'.js'),'utf8');
    assert(!/\.(?:request|uploadFile|setStorageSync|getUserInfo|getLocation)\(/.test(raw));
  }
  const c=page('chart');
  assert(!c.onShareAppMessage);c.example();
  assert.equal(c.data.palaces.length,12);assert(c.data.sample);
  c.inspect(tap(4));assert.equal(c.data.palace.name,c.data.palaces[4].name);
  c.clear();c.personal();c.change(change('date','2000-02-29'));c.change(change('province','1'));c.change(change('city','0'));c.change(change('time','23:59'));c.calculate();
  assert.equal(c.data.mode,'chart',c.data.error);assert(!c.data.sample);c.edit();c.change(change('unknown',true));c.calculate();
  assert.equal(c.data.mode,'chart');assert(!c.data.guide && c.data.partial);if(c.tree) assert(JSON.stringify(c.tree()).includes(c.data.summary));
  c.onHide();assert.equal(c.data.mode,'notice');assert(!JSON.stringify(c.data).includes('2000-02-29'));
  if(red)assert(!JSON.stringify(c.onCopyUrl()).includes('2000'));
  const d=page('chart');d.onLoad({view:'daily'});
  d.choose({detail:{value:'2024-02-10'}});assert.equal(d.data.day.lunar,'正月初一');
  d.move({currentTarget:{dataset:{step:1}}});assert.equal(d.data.day.lunar,'正月初二');
  assert(!d.data.guide);assert(!d.onShareAppMessage);
  tapRendered(d,'example');assert(d.data.profile);assert.equal(d.data.profile.pillars.join(' '),'甲戌 己巳 戊戌 丙辰');
  const old=d.data.guide;assert.equal(old.actions.length,3);
  assert(!JSON.stringify(d.tree()).includes(old.reasons[0]));tapRendered(d,'explain');
  for(const word of [old.color,old.number,old.direction,...old.actions,...old.reasons])assert(JSON.stringify(d.tree()).includes(word),word);
  tapRendered(d,'move',0);assert.equal(d.data.day.lunar,'正月初一');assert.notEqual(d.data.guide.color,old.color);
  tapRendered(d,'switchView');tapRendered(d,'inspect',2);assert.equal(d.data.palace.name,d.data.palaces[2].name);
  tapRendered(d,'switchView');d.onHide();assert.equal(d.data.guide,null);assert.equal(d.data.profile,null);
  for(const [birthday,time] of [['1994-05-12','08:00'],['2000-02-29','23:59'],['2024-02-04','16:29']]){
    const [year,month,day]=birthday.split('-').map(Number),[clockHour,clockMinute]=time.split(':').map(Number);
    const {profile}=core.natal(core.birthInfo({year,month,day,clockHour,clockMinute},'female'));
    d.personal();d.change(change('date',birthday));d.change(change('time',time));d.calculate();
    assert.deepEqual(JSON.parse(JSON.stringify(d.data.profile)),profile);
    for(const date of ['2026-12-17','2026-12-18','2024-02-04','2023-03-25']){
      d.choose({detail:{value:date}});
      assert.deepEqual(JSON.parse(JSON.stringify(d.data.guide)),core.recommend(profile,date));
      assert(JSON.stringify(d.tree()).includes(d.data.guide.color));
    }
    d.clear();
  }
  console.log('PASS WeChat bundle vs shared source: 3 profiles, 12 complete readings');
  const t=page('tarot');
  for(const [spread,i] of ['one','path','choice'].map((s,i)=>[s,i])){
    t.chooseSpread(tap(i));t.shuffle();assert.equal(t.data.mode,'shuffle');t.flush();assert.equal(t.data.mode,'pick');
    for(let n=0;n<[1,3,5][i];n++) t.draw(tap(n));
    assert.equal(t.data.mode,'result');assert.equal(new Set(t.data.rows.map(r=>r.index)).size,[1,3,5][i]);
    t.selectRow(tap([1,3,5][i]-1));t.toggleTicket();assert(t.data.row.task.length>0);
    if(t.tree)assert(JSON.stringify(t.tree()).includes(t.data.row.name));
    const payload=t.onShareAppMessage(), code=red?payload.query.slice(5):payload.path.split('?card=')[1];
    assert.match(code,new RegExp('^v[23]\\.'+spread+'(?:\\.\\d{1,2}[ur])+$'));
    const other=page('tarot');other.onLoad({card:code,birth:'2000-02-29',sex:'male',city:'上海',q:'PRIVATE_KEYWORD'});
    assert(!/PRIVATE_KEYWORD|2000-02-29|上海|male/.test(JSON.stringify(other.onShareAppMessage())));
    assert.equal(JSON.stringify(other.data.rows),JSON.stringify(t.data.rows));t.restart();
  }
  for(let index=0;index<78;index++)for(const face of ['u','r']){
    t.onLoad({card:'v3.one.'+index+face});assert.equal(t.data.row.index,index);assert(t.data.row.task);
    assert(fs.statSync(path.join(dir,'tarot',t.data.row.art)).size>100);t.restart();
  }
  t.onLoad({card:'v3.one.99u'});assert.equal(t.data.mode,'entry');
  t.startQuiz();t.answer(tap(1));t.backQuestion();assert.equal(t.data.previous,2);
  for(let i=0;i<20;i++)t.answer(tap(i%5));
  assert.equal(t.data.mode,'spirit');assert.equal(t.data.dimensions.length,5);
  assert(!JSON.stringify(t.onShareAppMessage()).includes('card='));
  if(!red){
    const locations=JSON.stringify(home.tree());
    for(const item of home.data.entries)assert(locations.includes('/'+item.page+'/index'));
    tapRendered(c,'example');tapRendered(c,'inspect',6);assert.equal(c.data.palace.name,c.data.palaces[6].name);
    tapRendered(t,'restart');tapRendered(t,'chooseSpread',2);tapRendered(t,'shuffle');t.flush();
    for(let i=0;i<5;i++)tapRendered(t,'draw',i);
    tapRendered(t,'selectRow',4);tapRendered(t,'toggleTicket');assert(JSON.stringify(t.tree()).includes(t.data.row.task));

  }
  console.log(platform+': 3 entrances, 12 palaces, clear-on-hide, 4 pillars, personal daily guide, calendar rollover, 3 spreads, all 156 faces, sharing round trips and 20 scenarios passed');
}

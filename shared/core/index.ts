import { Solar } from 'lunar-javascript';
import { analyzeBazi } from '../../lib/bazi/analyze';
import { generateChart } from '../../lib/ziwei/algorithm';
import { isValidGregorianDate } from '../../lib/ziwei/true-solar-time';
import type { BirthInfo } from '../../lib/ziwei/types';
import { getLiuRiSiHua } from '../../lib/ziwei/sihua';
import vocabulary from './daily-personal-copy.json';
import words from './words.json';
import reasons from './reasons-templates.json';

const cycle = ['木','火','土','金','水'] as const;
type Element = typeof cycle[number];
const branches = '子丑寅卯辰巳午未申酉戌亥';
const stems = '甲乙丙丁戊己庚辛壬癸';
const stemOf = (s: string) => cycle[Math.floor(stems.indexOf(s)/2)];
const branchOf = (s: string) => '水土木木土火火土金金土水'[branches.indexOf(s)] as Element;
export const firstDay = '1901-01-01', lastDay = '2099-12-31';
export const today = (now=Date.now()) => new Date(now+8*3600000).toISOString().slice(0,10);
export const shiftDay = (date:string, step:number) => new Date(Date.parse(date+'T00:00:00Z')+step*86400000).toISOString().slice(0,10);
export { birthInfo } from './birth';
export function natal(info:BirthInfo) {
  const a=info.timeUnknown ? null : analyzeBazi(info,info.longitude===undefined?'civil':'solar');
  const chart=generateChart(info);
  if (!a) {
    // Unknown time: never use the reference Ziwei hour to infer strength or a fourth pillar.
    const three=(hour:number)=>{
      const e=Solar.fromYmdHms(info.year,info.month,info.day,hour,hour?59:0,0).getLunar().getEightChar();
      e.setSect(2);
      return [e.getYear(),e.getMonth(),e.getDay()];
    };
    const end=three(23);
    const partial=three(0).map((v,i)=>v===end[i]?v:'交节待定');
    chart.lunarInfo.fourPillars=undefined;
    return {chart,profile:null,partial};
  }
  const pillars=a.pillars.map(p=>p.ganzhi);
  // The chart library also exposes approximate pillars at the double-hour midpoint.
  chart.lunarInfo.fourPillars=[pillars[0],pillars[1],pillars[2],pillars[3]];
  const counts={木:0,火:0,土:0,金:0,水:0};
  for(const p of a.pillars){counts[stemOf(p.stem)]++; counts[branchOf(p.branch)]++;}
  const i=cycle.indexOf(a.element as Element);
  const kind=a.referenceVerdict.includes('弱')?'weak':a.referenceVerdict.includes('旺')?'strong':'neutral';
  const neutral=[...new Set([...a.climate.stems.map(stemOf),...[...cycle].sort((x,y)=>counts[x]-counts[y])])];
  const [use,like]=kind==='weak'?[cycle[(i+4)%5],cycle[i]]:kind==='strong'?[cycle[(i+1)%5],cycle[(i+2)%5]]:neutral;
  const ming=chart.palaces.find(p=>p.isMingGong)!;
  const own=ming.stars.filter(s=>s.type==='major').map(s=>s.name);
  const stars=own.length?own:ming.borrowedStars||[];
  if(!stars.length) throw Error('命宫主星数据不完整。');
  const profile={
    pillars,counts,use,like,stars,kind:kind as keyof typeof words.strength,borrowed:!own.length,
    palaces:chart.palaces.map(q=>({name:q.name,branch:q.branch,stars:q.stars.map(s=>s.name)})),
    distribution:cycle.map(e=>e+' '+counts[e]).join('　'),
    master:a.dayMaster+a.element, strength:a.referenceVerdict,
    clock:(a.hasLongitude?'真太阳时 ':'北京时间 ')+a.selectedClock,
    warnings:a.warnings.filter(w=>a.hasLongitude||!w.startsWith('这张盘用的是北京时间')),
    rule:words.strength[kind],
    palace:'命宫在'+branches[ming.branch]+'，'+(own.length?'主星':'空宫借对宫')+stars.join('、')
  };
  return {chart,profile,analysis:a};
}
export type Profile=NonNullable<ReturnType<typeof natal>['profile']>;
export function calendar(date:string) {
  const [y,m,d]=date.split('-').map(Number);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<firstDay||date>lastDay||!isValidGregorianDate(y,m,d))throw Error('黄历日期超出范围或不存在。');
  const l=Solar.fromYmd(y,m,d).getLunar(), next=l.getNextJieQi(true);
  const term=l.getJieQi()||l.getPrevJieQi(true).getName();
  const season=['立春雨水惊蛰春分清明谷雨','立夏小满芒种夏至小暑大暑','立秋处暑白露秋分寒露霜降','立冬小雪大雪冬至小寒大寒'].findIndex(s=>s.includes(term));
  if(season<0)throw Error('节气数据缺失。');
  const flow=getLiuRiSiHua(l.getYear(),Math.abs(l.getMonth()),l.getDay(),l.getMonth()<0);
  if(!flow || flow.stemName!==l.getDayGan()) throw Error('流日干支不一致。');
  return { transforms:flow.transforms,date,lunar:l.getMonthInChinese()+'月'+l.getDayInChinese(),ganzhi:l.getDayInGanZhi(),term,
    seasonal:cycle[[0,1,3,4][season]],next:next.getName()+' · '+next.getSolar().toYmd(),
    weekday:'星期'+'日一二三四五六'[new Date(Date.UTC(y,m-1,d)).getUTCDay()] };
}

export function recommend(p:Profile,date:string,copy=vocabulary){
  const day=calendar(date), [gan,zhi]=day.ganzhi;
  const stem=stemOf(gan),branch=branchOf(zhi);
  const score=(e:Element)=>Number(e===stem)*3+Number(e===branch)*2+Number(e===day.seasonal);
  const preferred=score(p.like)>score(p.use)?p.like:p.use;
  const dominant=stem===branch && stem===preferred;
  const element=dominant?(preferred===p.use?p.like:p.use):preferred;
  const style=copy.elements[element], parity=stems.indexOf(gan)%2;
  const swatch=style.colors.swatches[parity],star=p.stars[parity%p.stars.length];
  const focus=p.palaces.find(q=>q.branch===branches.indexOf(zhi))!;
  const groups=copy.palaceFocusGroups;
  const key=groups.人际与家庭.covers.includes(focus.name)?'人际与家庭':focus.name as keyof typeof groups;
  const group=groups[key];
  const events=(['禄','权','科','忌'] as const).filter(k=>focus.stars.includes(day.transforms[k]));
  const tone=events.length?events[0]:'平', voice=copy.ziweiSihuaTone[tone];
  const birth=p.pillars[2][1];
  const delta=Math.abs(branches.indexOf(birth)-branches.indexOf(zhi));
  const trio=['申子辰','亥卯未','寅午戌','巳酉丑'].some(set=>set.includes(zhi)&&set.includes(birth)&&
    zhi!==birth&&[...set].every(b=>b===zhi||p.pillars.some(x=>x[1]===b)));
  const relation=copy.baziRelationActions[delta===6?'clash':(branches.indexOf(birth)+branches.indexOf(zhi))%12===1?'combine':trio?'trio':'ordinary'];
  const starGroup=Object.values(copy.mingStarGroups).find(g=>g.stars.includes(star))!;
  const action=group.actionsBySihua[tone];
  const idx=branches.indexOf(zhi);
  // Prefer a tip that mentions an actual wearable, object or colour in the palette.
  const colorTips=style.colors.tips.filter(t=>/[色绿青树粉杏暖木白银灰蓝]/.test(t));
  const options=colorTips.length?colorTips:style.colors.tips;
  const tips=[options[idx%options.length],style.numbers.tips[idx%style.numbers.tips.length],style.direction.tips[parity]];
  const phrase=reasons.sihuaPhrases[tone].replace('{star}',tone==='平'?'':day.transforms[tone]);
  const fields:Record<string,string>={
    master:p.master,strengthShort:reasons.strengthShort[p.kind],term:day.term,ganzhi:day.ganzhi,
    elementLabel:style.label,color:swatch.name,accent:style.colors.accentName,number:style.numbers.display,
    direction:style.direction.primary,focus:focus.name.replace(/宫$/,''),sihuaPhrase:phrase,
    relationLabel:relation.label,focusGroup:group.group,star
  };
  const notes=reasons.templates.map(t=>t.replace(/\{(\w+)\}/g,(_,name)=>fields[name])
    .replace('你的命宫由「'+star+'」坐照',p.borrowed?'你的命宫借对宫的「'+star+'」来读':'你的命宫里有「'+star+'」')
    .replace('今天是','这一天是').replace('今天流日','流日')
    .replace('；叠加你的本命日支与今日地支','。再看本命和这一天的地支关系'));
  const alignment='用'+p.use+'、喜'+p.like+'。日干'+gan+'属'+stem+'，日支'+zhi+'属'+branch+'，'+day.term+'时节属'+day.seasonal+'。'+
    (dominant?'干支都属'+preferred+'，搭配时用'+element+'来调和。':score(p.use)===score(p.like)?'两者呼应相当，优先取'+p.use+'。':'其中与'+element+'的呼应更强。');
  return {...day,element,color:swatch.name,hex:swatch.hex,accent:style.colors.accentName,
    direction:style.direction.primary,number:style.numbers.display,tips,
    focus:focus.name,theme:group.group+' · '+voice.label,less:voice.lessToday,
    actions:[action,relation.action,starGroup.selfCareAction],notice:words.notice,
    reasons:[notes[0],alignment+' '+style.numbers.basis+'。'+style.direction.basis+'。',notes[1],notes[2]]};
}

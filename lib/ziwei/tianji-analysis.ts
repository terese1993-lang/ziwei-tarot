import {palaceReadingCopy} from './palace-reading-copy';
/** Editorial application of Tianji's natal palace and fixed-sihua method. */
import type { Palace, Star, ZiweiChart } from './types';
import { BRANCHES } from './constants';
import { detectPatterns, type Pattern } from './patterns';
import { PALACE_GUIDANCE, STAR_READINGS, THEME_ACTIONS, type ReadingTheme } from './reading-notes';
import courseRules from './tianji-reading-rules.json';

export const LOCAL_TOPICS = [
  {key:'overview',label:'总览',palace:'命宫'}, {key:'personality',label:'性格',palace:'命宫'},
  {key:'love',label:'感情',palace:'夫妻'}, {key:'career',label:'事业',palace:'官禄'},
  {key:'wealth',label:'财运',palace:'财帛'}, {key:'spirit',label:'精神生活',palace:'福德'},
] as const;
export type LocalTopic = typeof LOCAL_TOPICS[number]['key'];
export interface ReadingEvidence { label:string; text:string }
export interface Explanation {
  title:string; text:string; source:string; advice?:string;
  evidence?:ReadingEvidence[]; references?:{title:string;href:string}[];
}
export const PALACE_SCOPE:Record<string,string>={
  命宫:'个人处事方式与性格倾向',兄弟:'手足关系与合作',夫妻:'亲密关系中的互动方式',
  子女:'子女与晚辈关系',财帛:'收入、资源取得和使用',疾厄:'日常照顾与身体负担',
  迁移:'外出与环境变化',仆役:'朋友、同事与合作关系',官禄:'工作方式与职责',
  田宅:'居住环境与家庭积累',福德:'精神生活与休息方式',父母:'长辈关系',
};
export const normalizePalace=(name:string)=>name==='命宫'?name:name.replace(/宫$/,'').replace('交友','仆役');
export const palaceTitle=(p:Palace)=>`${p.name}${p.name.endsWith('宫')?'':'宫'}（${BRANCHES[p.branch]}）`;
const palace=(c:ZiweiChart,name:string)=>c.palaces.find(p=>normalizePalace(p.name)===name);
const majors=(p?:Palace)=>p?.stars.filter(s=>s.type==='major')??[];
const starLabel=(s:Star)=>`${s.name}${s.brightnessRaw?`〔${s.brightnessRaw}〕`:''}${s.siHua?`化${s.siHua}`:''}`;
const facts=(p:Palace)=>`${palaceTitle(p)}：${p.stars.map(starLabel).join('、')||'未列星曜'}。`;
function context(c:ZiweiChart,p:Palace){
  const own=majors(p),opposite=c.palaces.find(x=>x.branch===(p.branch+6)%12);
  const borrowed=own.length?[]:majors(opposite);
  return {own,opposite,borrowed,stars:own.length?own:borrowed};
}
function related(c:ZiweiChart,p:Palace){return [4,8,6].flatMap(offset=>c.palaces.filter(x=>x.branch===(p.branch+offset)%12));}
function references(keys:string[]){return [...new Set(keys)].flatMap(key=>{const r=courseRules[key as keyof typeof courseRules];return r?[{title:r.title,href:r.href}]:[];});}
function ruleText(keys:string[]){if(process.env.NEXT_PUBLIC_TOY_BUILD==='1')return '';return [...new Set(keys)].flatMap(key=>{const r=courseRules[key as keyof typeof courseRules];return r?[r.summary]:[];}).join(' ');}
function make(title:string,text:string,placements:Palace[],keys:string[],reason:string,advice?:string):Explanation{
  if(process.env.NEXT_PUBLIC_TOY_BUILD==='1')return {title,text,advice,source:''};
  return {title,text,advice,source:`《天纪》：${ruleText(keys)}`,evidence:[
    {label:'这张盘的配置',text:[...new Map(placements.map(p=>[p.branch,p])).values()].map(facts).join('\n')},
    {label:'课程怎么读',text:ruleText(keys)},
    {label:'为什么这样解释',text:reason},
  ],references:references(keys)};
}
function themeOf(p:Palace):ReadingTheme{
  return ({命宫:'personality',夫妻:'love',官禄:'career',财帛:'wealth',福德:'spirit',迁移:'career',田宅:'wealth'} as Record<string,ReadingTheme>)[normalizePalace(p.name)]??'personality';
}
function starReading(p:Palace,s:Star){
  const name=normalizePalace(p.name),note=STAR_READINGS[s.name];if(!note)return '';
  if(['命宫','夫妻','官禄','财帛','福德'].includes(name))return note[themeOf(p)];
  if(name==='迁移')return `进入新环境、对外接触时，${s.name}这一面更重${note.strength}。${note.career}适应新团队时，要留意自己是否${note.friction}。`;
  if(name==='田宅')return `在居住与家庭积累上，${s.name}这一面更重${note.strength}。安排住处、家用或长期投入时，容易${note.friction}。先确认共同生活的人分别需要什么，再把费用、维护和决定方式安排清楚。`;
  const roles:Record<string,string>={兄弟:'与手足、同辈商量事情',仆役:'与朋友、同事合作',子女:'照顾和培养晚辈',父母:'与长辈相处'};
  return `${roles[name]??'处理这一领域的事情'}时，${s.name}提供的理解角度是${note.strength}。合作顺畅时，这能成为支持；磨合时则要留意是否${note.friction}。${PALACE_GUIDANCE[name]?.action??''}`;
}
const PAIRS:Record<string,string>={
  '七杀、廉贞':'廉贞重分寸与立场，七杀重决断与行动。这一组有投入、有坚持，也容易在意见不同时互不退让。把必须坚持的条件与可以商量的做法分开，会更容易找到双方都愿意行动的办法。',
  '紫微、贪狼':'紫微想把方向和标准掌握好，贪狼又容易被新的关系、兴趣和机会吸引。两者放在一起，长处是能把人和资源组织起来；难点是机会一多，自己想负责的事情也跟着增加。',
  '天机、太阴':'天机负责想办法、作调整，太阴更在意细节和是否踏实。这一组适合细致规划、逐步打磨；但也容易一边想改变，一边反复确认，给自己设一个试行期限会更容易推进。',
  '天同、太阴':'天同重人和与舒适，太阴重感受与细节。这一组更需要稳定、温和的相处环境；不满容易藏在细节里，早一点说出具体需要，比累积到最后才谈更好。',
  '武曲、贪狼':'武曲重结果和资源，贪狼重交往与机会。这一组能把实际执行与对外开拓连起来；也要防止事情接得太多，让开销和承诺超过真正能完成的量。',
  '天机、天梁':'天机善于找办法，天梁重经验和原则。这一组适合把复杂问题拆开、整理成别人能用的方法；需要防止一再替别人想办法，自己的任务却没有留下时间。',
  '太阳、巨门':'太阳愿意出面、表达和承担，巨门擅长辨析、追问和讲理由。这一组较重沟通与说服；若太急着讲清，讨论也容易变得有压力。先讲结论，再讲关键理由，比较容易形成共识。',
  '天府、紫微':'紫微重方向和主导，天府重稳定运转和资源维护。这一组适合把目标变成持续运作的安排；既要有人负责决定，也要给具体执行留出足够的时间和分工。',
  '武曲、破军':'武曲重执行和实际结果，破军希望改变失效的做法。这一组有解决问题的行动力；重整之前先核算成本，把仍有用的成果留下，会比每次从头开始更能积累。',
};
function synthesis(c:ZiweiChart,p:Palace){
  const {stars}=context(c,p),names=stars.map(s=>s.name),key=[...names].sort().join('、');
  if(!stars.length)return '先把本宫及对宫的星曜资料补齐，再结合相关宫位继续阅读。';
  if(PAIRS[key])return PAIRS[key];
  const notes=stars.map(s=>STAR_READINGS[s.name]).filter(Boolean);
  return notes.length>1?`这一宫同时有${names.join('、')}，${notes.map(n=>n.strength).join('与')}需要一起发挥。遇到分歧时，分别留意${notes.map(n=>n.friction).join('；')}。`:`这一宫的重点是${notes[0]?.strength??names.join('、')}。发挥时要留意${notes[0]?.friction??'具体任务的条件和分工'}。`;
}
const SIHUA_MEANING:Record<string,string>={
  禄:'更容易成为你愿意经营、积累资源的一处。重视能否把机会留成稳定成果，也要看所得是否覆盖付出。',
  权:'更强调主见、责任与决定权。容易主动承担或希望把事情定下来，需要把谁负责、谁作决定谈清楚。',
  科:'更重学习、专业、表达与被认可。适合把能力整理成作品、方法或可展示的成果，让别人看见你具体做得好在哪里。',
  忌:'是容易挂心、反复投入或遇到摩擦的一处。先分清什么值得继续做、什么需要停止追加，别只靠自己多付出维持。',
};
const SIHUA_DOMAIN:Record<string,Record<string,string>>={
  命宫:{禄:'处事时更重实际收获和生活的踏实感。把能持续做好的事留下来，逐步形成自己的积累。',权:'对自己的标准和选择有主见，愿意承担决定。合作时给别人明确的参与空间，会更容易得到支持。',科:'学习、表达和专业形象是建立认可的重要方式。把能力做成可以展示的成果，比反复证明自己更有效。',忌:'容易对自己的表现反复不满意，或在一件事上耗费过多心力。先定好做到什么程度就算完成。'},
  夫妻:{禄:'相处中看重照顾和共同生活的满足感。把实际的关心落实到稳定陪伴和日常安排。',权:'双方对决定和相处节奏容易有主见。重要事情先确认谁负责，避免一方越关心、另一方越觉得被安排。',科:'关系更重交流、理解和相处分寸。谈分歧时把自己的需要说清，给对方足够的回应时间。',忌:'关系中容易挂心回应、承诺和彼此的距离。少靠猜测或不断追加付出来求确认，直接谈清期待。'},
  官禄:{禄:'更重工作能否带来实在回报。适合把已有能力做成稳定交付，再谈职责扩大与报酬调整。',权:'职责、决定权和担当是工作重点。承担任务时把权限、支持和验收标准一起谈妥。',科:'专业、学习和成果的可见度很重要。把经验整理成作品、文档或方法，更利于让别人认可贡献。',忌:'工作容易成为反复操心的地方。把返工、职责不清和无止境追加的任务单独列出，逐项明确边界。'},
  财帛:{禄:'重视取得收入和留存资源。把已有回报的事情经营稳定，收支分开记录，保留持续积累。',权:'对钱款和资源分配更想有决定权。共同支出时先谈分配规则和各自能承担的金额。',科:'收入的经营侧重专业和信誉。明确自己的服务内容和交付标准，让收费与实际贡献相匹配。',忌:'收支、回款和付出是否值得，容易反复挂心。先厘清应收、必要开支和试错预算，不替含糊承诺垫上过多资源。'},
  福德:{禄:'兴趣、享受和内心满足，是愿意投入资源的地方。留一份能安心使用的休闲预算，也保留不花钱的放松方式。',权:'内心容易对自己有要求，休息时仍想着怎样安排。给每天定一个停下来的时间，让精力有恢复的机会。',科:'学习、阅读或安静打磨兴趣，可以帮助你获得满足。选一件喜欢的事持续做，不必把所有兴趣都变成任务。',忌:'更容易反复回想和放不下。把尚未解决的问题写成具体下一步，减少在休息时继续在脑中争论。'},
  迁移:{禄:'外部往来和新环境值得经营。先了解对方实际需要，再把接触转成有内容的合作。',权:'在外部场合容易承担、出面或希望掌握节奏。先了解新环境的规则，再争取与责任对应的权限。',科:'外部认可与专业形象相连。对外介绍自己时，准备清楚的作品、经验和交付内容。',忌:'外部机会、人际回应或环境变化容易让你挂心。新联系先小范围接触，看对方是否兑现承诺，再决定投入多少。'},
  仆役:{禄:'合作和朋友往来值得经营。把支持落实到具体分工，给长期互惠的关系留出时间。',权:'合作中的主导与决定方式要先讲清。尊重彼此专长，也确认最后由谁负责。',科:'专业交流、知识分享和同业联系是可经营的支持。遇到问题，找有经验且愿意给出具体帮助的人商量。',忌:'合作与人情容易带来反复付出。先看对方做了什么，再扩大托付，避免默认由自己一直补位。'},
};
function sihuaReading(p:Palace,s:Star){
  const name=normalizePalace(p.name);
  if(name==='疾厄')return `${s.name}化${s.siHua}落在${palaceTitle(p)}。这一宫保留为日常照顾的提醒：留意真实的睡眠、休息与身体负担，安排工作时给恢复留出时间。`;
  return `${s.name}化${s.siHua}落在${palaceTitle(p)}，重点在${PALACE_SCOPE[name]}。${SIHUA_DOMAIN[name]?.[s.siHua!]??SIHUA_MEANING[s.siHua!]}`;
}
function palaceBrief(c:ZiweiChart,p:Palace){
  const {stars,own,opposite}=context(c,p);
  const placement=own.length?`${palaceTitle(p)}由${stars.map(s=>s.name).join('、')}坐守`:`${palaceTitle(p)}没有十四主星，参考对宫${opposite?palaceTitle(opposite):''}的${stars.map(s=>s.name).join('、')||'配置'}`;
  return `${placement}。${synthesis(c,p)}`;
}

export function explainPalace(c:ZiweiChart,p:Palace):Explanation[]{
  const name=normalizePalace(p.name),{own,opposite,stars,borrowed}=context(c,p);
  const guidance=PALACE_GUIDANCE[name],scope=PALACE_SCOPE[name]??'这一生活领域';
  const placements=[p,...(borrowed.length&&opposite?[opposite]:[])];
  const config=own.length?`本宫主星为${own.map(s=>s.name).join('、')}。`:`本宫没有十四主星，结合对宫${opposite?palaceTitle(opposite):''}的${borrowed.map(s=>s.name).join('、')||'星曜'}一起读。`;
  const items=[make(palaceTitle(p),`${palaceReadingCopy[name]??guidance?.meaning??`这一宫主要看${scope}。`}${config}`,placements,['network',...stars.map(s=>s.name)],`先确定本宫讨论的是${scope}，再解释实际落在这里的星曜。${borrowed.length?'本宫空宫，所以另外列出对宫主星；生年四化仍按原宫保留。':''}`)];
  if(name==='疾厄'){
    items.push(make('日常怎样照顾自己',guidance.meaning,[p],['network'],'这一部分保留实际星曜配置，日常安排从真实作息与身体感受出发。',guidance.action));
    const marks=p.stars.filter(s=>s.siHua).map(s=>s.name+'化'+s.siHua);
    items.push(make('本宫生年四化',marks.length?marks.join('、')+'落在本宫。':'本宫没有生年四化标记。',[p],['fixed'],'按本命盘上星曜所在的宫位列出。'));
    return items;
  }
  items.push(make(stars.length>1?'这组星放在一起看':'这一宫的重点',synthesis(c,p),placements,stars.map(s=>s.name),`综合${stars.map(s=>s.name).join('、')||'已录入的配置'}在${scope}中的作用，既看可发挥的能力，也看相处或做事时容易出现的摩擦。`,guidance?.action));
  for(const s of stars){
    const text=starReading(p,s);if(!text)continue;
    items.push(make(`${s.name}${own.length?'在本宫':' · 对宫参考'}`,text,placements,[s.name],`${s.name}在课程中的基础含义是：${ruleText([s.name])}。本段把这些含义放到${scope}中解释。${s.brightnessRaw?`盘上亮度为${s.brightnessRaw}，亮度另列在下方一起核对。`:''}`));
  }
  const bright=own.filter(s=>s.brightnessRaw);
  if(bright.length)items.push(make('庙旺落陷怎样影响发挥',bright.map(s=>`${s.name}为${s.brightnessRaw}。${s.brightness==='dim'?`这一面更需要经营，尤其留意${STAR_READINGS[s.name]?.friction??'沟通和分工上的摩擦'}。`:s.brightness==='bright'?`这一面的发挥条件较好，可以多用在${STAR_READINGS[s.name]?.strength??'本宫相关事务'}上。`:'这一面更要结合实际任务、同宫星曜和四化来把握。'}`).join('\n\n'),[p],bright.map(s=>s.name),'同一颗星的名称、亮度和四化是三个不同记录；本段按本命亮度说明发挥条件，生年四化在下一段单列。'));
  const transformed=p.stars.filter(s=>s.siHua);
  items.push(make('本宫生年四化',transformed.length?transformed.map(s=>sihuaReading(p,s)).join('\n\n'):'本宫没有生年四化标记。阅读时以本宫主星、同宫辅助星和三方四正为重点。',[p],['fixed',...transformed.map(s=>s.siHua!)],transformed.length?transformed.map(s=>`${s.name}化${s.siHua}实际落在${palaceTitle(p)}，因此围绕${scope}解释。`).join(' '):'四化没有落在本宫，就不从对宫或大限另添本命四化。'));
  const helpers=p.stars.filter(s=>['左辅','右弼','文昌','文曲','天魁','天钺','禄存'].includes(s.name));
  const pressure=p.stars.filter(s=>['擎羊','陀罗','火星','铃星','地空','地劫'].includes(s.name));
  if(helpers.length||pressure.length){
    const helpText=helpers.length?`同宫有${helpers.map(s=>s.name).join('、')}。${helpers.some(s=>['文昌','文曲'].includes(s.name))?'昌曲把学习、表达和才艺带进这一领域，适合把想法和约定写清楚。':''}${helpers.some(s=>['左辅','右弼'].includes(s.name))?'辅弼增加协助与配合的主题，遇事可以明确向谁求助、如何分工。':''}${helpers.some(s=>['天魁','天钺'].includes(s.name))?'魁钺侧重提携与机会，平时保持专业联系、让人看见能力，会更容易接到合适的帮助。':''}${helpers.some(s=>s.name==='禄存')?'禄存重资源留存，已有的收入、技能和支持值得持续维护。':''}`:'';
    const pressureText=pressure.length?`同宫还有${pressure.map(s=>s.name).join('、')}，这一领域也要考虑阻力和消耗。${pressure.some(s=>['火星','铃星','擎羊'].includes(s.name))?'遇到突然的分歧或催促，先核对再回应，减少一时着急带来的摩擦。':''}${pressure.some(s=>s.name==='陀罗')?'反复拖延的事要设一个确认日期，别一直等下去。':''}${pressure.some(s=>['地空','地劫'].includes(s.name))?'口头支持和实际可用资源分开确认，合作与支出分步落实。':''}`:'';
    items.push(make('支持与阻力一起看',[helpText,pressureText].filter(Boolean).join('\n\n'),[p],['network',...(helpers.some(s=>['文昌','文曲'].includes(s.name))?['changqu']:[])],`辅助星与煞曜都实际位于${palaceTitle(p)}。这里把同宫条件与主星一同阅读，建议对应落实到协作、沟通和资源安排。`));
  }
  return items;
}
function networkReading(c:ZiweiChart,p:Palace):Explanation{
  const others=related(c,p);
  return make('三方四正怎样连起来',others.map(other=>`${palaceTitle(other)}主要联系${PALACE_SCOPE[normalizePalace(other.name)]}：${palaceBrief(c,other)}`).join('\n\n'),[p,...others],['network'],`以${palaceTitle(p)}为中心，三合是${others.slice(0,2).map(palaceTitle).join('、')}，对宫是${others[2]?palaceTitle(others[2]):'待补'}。这些领域会影响本宫问题，所以分别保留星曜所在宫位，再讨论怎样相互配合。`);
}
function overview(c:ZiweiChart):Explanation[]{
  const ming=palace(c,'命宫')!,career=palace(c,'官禄')!,wealth=palace(c,'财帛')!,travel=palace(c,'迁移')!;
  const shen=c.palaces.find(p=>p.branch===c.shenGongBranch)!;
  const {stars}=context(c,ming);
  const items=[make('命盘概况',[
    `${c.wuxingJuName}，命宫在${BRANCHES[c.mingGongBranch]}，身宫在${BRANCHES[c.shenGongBranch]}。${palaceBrief(c,ming)}`,
    `把工作与收入一起看：官禄宫是${context(c,career).stars.map(s=>s.name).join('、')||'待补配置'}，更重${context(c,career).stars.map(s=>STAR_READINGS[s.name]?.strength).filter(Boolean).join('、')}；财帛宫是${context(c,wealth).stars.map(s=>s.name).join('、')||'待补配置'}，要把发挥能力与取得报酬、留住资源连接起来。`,
    `迁移宫看外部环境，身宫看后天投入。你的身宫落在${palaceTitle(shen)}，生活中值得持续经营的是${PALACE_SCOPE[normalizePalace(shen.name)]}。`,
  ].join('\n\n'),[ming,career,wealth,travel,shen],['ming','network','shen',...stars.map(s=>s.name)],'先由命宫与对宫确定处事倾向，再用官禄、财帛看工作和收入如何衔接，最后核对迁移与身宫，找到外部环境及后天投入的重点。')];
  const network=[ming,career,wealth,travel];
  const present=new Set(network.flatMap(p=>p.stars.map(s=>s.name)));
  const lines:string[]=[];
  if(present.has('天府')&&present.has('天相'))lines.push('命财官迁同时见天府、天相，工作与收入的经营比较重组织、稳定职责和协作。适合把一项能力做成能长期交付的服务或岗位价值，谈清自己的贡献、权限和报酬，而不是只靠人情不断补位。');
  if(['七杀','破军','贪狼'].every(s=>present.has(s)))lines.push('命财官迁会齐七杀、破军、贪狼，行动、开拓和变化较突出。适合在清楚的目标下处理难题、尝试新路；也要把投入和回款分阶段检查，留住每次改变后真正有用的经验。');
  if(present.has('太阳')&&present.has('巨门'))lines.push('命财官迁同时见太阳、巨门，承担与表达连在一起。能否把事情讲明白、让人理解自己的价值，会影响工作推进；沟通时把结论、理由和对方需要行动的一步分开，减少反复解释。');
  if(present.has('紫微')){
    const assistants=['左辅','右弼'].filter(s=>present.has(s));
    lines.push(`这组宫位见紫微，${assistants.length===2?'左辅、右弼也在其中，主导与协助可以配合起来。':assistants.length?`同时见${assistants[0]}，可以经营已有的协助。`:'辅弼未在这组宫位出现，更要主动建立分工和支持。'}有想法时，不只确定方向，也确认谁能帮你把事情做完。`);
  }
  if(lines.length)items.push(make('整盘的力量，怎样配合',lines.join('\n\n'),network,['network',...(present.has('紫微')?['紫微']:[]),...(present.has('天府')?['天府']:[]),...(present.has('天相')?['天相']:[])],'这里逐一核对命宫、财帛、官禄、迁移实际出现的星曜，再把主导、协作、表达和资源经营连起来解释。上述组合描述按已出现的星曜生成。',THEME_ACTIONS.career));
  items.push(make('你的长处，怎样用起来',stars.map(s=>STAR_READINGS[s.name]?.personality).filter(Boolean).join('\n\n'),[ming,...(context(c,ming).borrowed.length?[travel]:[])],['ming',...stars.map(s=>s.name)],`命宫实际配置与对宫借星条件见上方，采用${stars.map(s=>s.name).join('、')}理解处事方式。`,THEME_ACTIONS.personality));
  items.push(make('工作与收入，怎样配合',[
    `工作这一面，${palaceBrief(c,career)}${context(c,career).stars.map(s=>STAR_READINGS[s.name]?.career).filter(Boolean).join('')}`,
    `收入这一面，${palaceBrief(c,wealth)}${context(c,wealth).stars.map(s=>STAR_READINGS[s.name]?.wealth).filter(Boolean).join('')}`,
  ].join('\n\n'),[ming,career,wealth,travel],['network',...context(c,career).stars.map(s=>s.name),...context(c,wealth).stars.map(s=>s.name)],'《天纪》要求命财官迁联读，所以这里同时比较工作中能发挥的方式，以及资源怎样取得、分配和留存。',THEME_ACTIONS.career));
  items.push(make('外部机会与后天投入',`${palaceBrief(c,travel)}\n\n身宫落在${palaceTitle(shen)}：${PALACE_GUIDANCE[normalizePalace(shen.name)]?.meaning??''}${normalizePalace(shen.name)==='迁移'?'身宫与迁移重合，换环境、对外往来和适应新的人事关系，是后天投入比较集中的地方。':`后天经营可以优先落实到${PALACE_SCOPE[normalizePalace(shen.name)]}。`}`,[travel,shen],['network','shen',...context(c,travel).stars.map(s=>s.name)],`迁移宫在${BRANCHES[travel.branch]}，身宫在${BRANCHES[shen.branch]}；先确认二者${travel.branch===shen.branch?'重合':'分属不同位置'}，再区分外部机会与长期投入。`,PALACE_GUIDANCE[normalizePalace(shen.name)]?.action));
  const changes=c.palaces.flatMap(p=>p.stars.filter(s=>s.siHua).map(s=>({p,s})));
  for(const kind of ['禄','权','科','忌']){
    const rows=changes.filter(({s})=>s.siHua===kind);if(!rows.length)continue;
    const heading=rows.every(({p})=>normalizePalace(p.name)==='疾厄')?'身体负担与休息安排':({禄:'资源更值得经营在哪里',权:'哪些事容易想自己负责',科:'怎样让能力被看见',忌:'哪里最容易挂心和反复投入'} as Record<string,string>)[kind];
    items.push(make(heading,rows.map(({p,s})=>sihuaReading(p,s)).join('\n\n'),rows.map(x=>x.p),['fixed',kind,...rows.map(x=>x.s.name)],rows.map(({p,s})=>`${s.name}生年化${kind}在${palaceTitle(p)}，所以把${kind}的含义对应到${PALACE_SCOPE[normalizePalace(p.name)]}。`).join(' ')));
  }
  items.push(decadeReading(c));return items;
}
function decadeReading(c:ZiweiChart):Explanation{
  const dx=c.daXians[c.currentDaXianIndex],p=dx&&c.palaces.find(p=>p.branch===dx.palaceBranch);
  if(!dx||!p)return {title:'当前大限',text:'当前处于童限阶段，尚未进入第一步大限。',source:'按五行局起限年龄与当前虚岁核对，第一步大限尚未开始。',evidence:[{label:'年龄与起限',text:`当前虚岁${c.currentAge}岁；第一步大限${c.daXians[0]?.startAge??'待定'}岁开始。`}],references:references(['decade'])};
  const around=related(c,p);
  return make('当前大限',`今年虚岁${c.currentAge}岁，正在${dx.startAge}–${dx.endAge}岁的大限，落${palaceTitle(p)}。这一阶段的阅读重点是${PALACE_SCOPE[normalizePalace(p.name)]}。\n\n${palaceBrief(c,p)}\n\n同时联系${around.map(palaceTitle).join('、')}，分别涉及${around.map(x=>PALACE_SCOPE[normalizePalace(x.name)]).join('、')}。安排这一阶段的事情时，这几方面的时间和资源要一起考虑。`,[p,...around],['decade',...context(c,p).stars.map(s=>s.name)],`当前年龄位于${dx.startAge}至${dx.endAge}岁，先取本命${palaceTitle(p)}为大限阅读入口，再看它的三方四正。本段保留原本的生年四化。`,PALACE_GUIDANCE[normalizePalace(p.name)]?.action);
}
export function explainTopic(c:ZiweiChart,topic:LocalTopic):Explanation[]{
  if(topic==='overview')return overview(c);
  const definition=LOCAL_TOPICS.find(t=>t.key===topic)!,p=palace(c,definition.palace);
  if(!p)return [{title:'缺少宫位数据',text:'此命盘没有找到对应宫位。',source:'需要补齐这一宫的星曜与地支位置。'}];
  const items=explainPalace(c,p);
  if(topic==='love'){
    const rest=palace(c,'福德');if(rest)items.splice(2,0,make('关系也要看内心需要',`夫妻宫侧重双方怎样相处，福德宫侧重你心里怎样才算舒服。\n\n${palaceBrief(c,rest)}${context(c,rest).stars.map(s=>STAR_READINGS[s.name]?.spirit).filter(Boolean).join('')}\n\n因此谈关系时，要同时确认实际分工与相处感受，别只讨论谁做得更多，也问问双方真正需要什么。`,[p,rest],['love',...context(c,rest).stars.map(s=>s.name)],'按《天纪》夫妻宫兼看福德的规则，把关系互动与内在需要分开说明，再合起来看。',THEME_ACTIONS.love));
  }
  if(topic==='wealth'){
    const home=palace(c,'田宅');if(home)items.push(make('收入怎样留下积累',`${palaceBrief(c,home)}\n\n财帛看取得和使用资源，田宅补看生活基础与积累。可以把日常收入、居住支出和长期维护放在同一份预算里，避免眼前有进账，长期负担却越来越重。`,[p,home],['network',...context(c,home).stars.map(s=>s.name)],'本段将财帛的资源往来与田宅的家庭基础分开列出，再讨论怎样把收入转为稳定积累。',PALACE_GUIDANCE.田宅.action));
  }
  items.push(networkReading(c,p));return items;
}
export function getLocalPatterns(c:ZiweiChart):Pattern[]{return detectPatterns(c);}
export function exportLocalReport(c:ZiweiChart):string{
  const lines=['紫微斗数 · 天纪命盘解读',''];
  if(c.birthInfo.timeUnknown)lines.push('出生时辰未定，以下为子时试排。','');
  const append=(item:Explanation)=>lines.push(`### ${item.title}`,item.text,...(item.advice?[`可以这样做：${item.advice}`]:[]),...(item.evidence??[]).map(e=>`${e.label}：${e.text}`),`资料依据：${item.source}`,'');
  for(const topic of LOCAL_TOPICS){lines.push(`## ${topic.label}`);explainTopic(c,topic.key).forEach(append);}
  lines.push('## 十二宫');for(const p of c.palaces)explainPalace(c,p).forEach(append);
  lines.push('## 格局');for(const p of getLocalPatterns(c))lines.push(p.name,p.description,`条件：${p.conditions?.required.join('、')??''}`,`配合条件：${p.conditions?.bonus?.join('、')??''}`,`需留意：${p.conditions?.breaking?.join('、')??''}`,`资料：${p.source??''}`,'');
  return lines.join('\n');
}

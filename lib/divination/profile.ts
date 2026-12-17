import type { ZiweiChart } from '@/lib/ziwei/types';
export const PROFILE_KEY='ziwei-tarot-linked-v1';
export const PROFILE_EVENT='ziwei-linked-chart-change';
export const palaceNames=['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','仆役','官禄','田宅','福德','父母'] as const;
export const majorStars=['紫微','天机','太阳','武曲','天同','廉贞','天府','太阴','贪狼','巨门','天相','天梁','七杀','破军'];
const otherStars=['左辅','右弼','文昌','文曲','天魁','天钺','禄存','擎羊','陀罗','火星','铃星','地空','地劫','天马','红鸾','天喜'];
export const starNames=[...majorStars,...otherStars];
export type ProfileStar={name:string;siHua?:'禄'|'权'|'科'|'忌';brightnessRaw?:string};
export type ProfilePalace={name:string;branch?:number;stars:ProfileStar[];isShen?:boolean};
export type ChartProfile={version:1;kind:'ziwei-profile';label:string;origin:'system'|'file'|'image';palaces:ProfilePalace[]};
const traditional:Record<string,string>={'宮':'宫','機':'机','陽':'阳','陰':'阴','貪':'贪','門':'门','殺':'杀','軍':'军','輔':'辅','鉞':'钺','祿':'禄','鈴':'铃','馬':'马','紅':'红','鸞':'鸾','遷':'迁','僕':'仆','財':'财','權':'权','廟':'庙','羅':'罗','閑':'闲','閒':'闲'};
export function simplify(text:string){return text.replace(/[宮機陽陰貪門殺軍輔鉞祿鈴馬紅鸞遷僕財權廟羅閑閒]/g,c=>traditional[c]||c);}
export function canonicalPalace(name:string){const n=simplify(name).replace(/\s/g,'').replace('交友','仆役').replace('事业','官禄').replace('财运','财帛');return n==='命宫'?n:n.replace(/宫$/,'');}
export function parseStars(text:string):ProfileStar[]{
  const clean=simplify(text).replace(/\s/g,'');
  const hits=[...clean.matchAll(new RegExp(starNames.join('|'),'g'))];
  return hits.map((m,i)=>{const after=clean.slice(m.index!+m[0].length,hits[i+1]?.index??clean.length);return {name:m[0],...(after.match(/(?:生年)?化([禄权科忌])/)?.[1]?{siHua:after.match(/(?:生年)?化([禄权科忌])/)![1] as ProfileStar['siHua']} :{}),...(after.match(/[庙旺得利平不闲陷地]/)?.[0]?{brightnessRaw:after.match(/[庙旺得利平不闲陷地]/)![0]}:{})};}).filter((s,i,all)=>all.findIndex(x=>x.name===s.name)===i);
}
function palaceFromUnknown(value:unknown):ProfilePalace {
  if(!value||typeof value!=='object')throw Error('宫位格式不正确。');
  const p=value as Record<string,unknown>,name=canonicalPalace(String(p.name||''));
  if(!palaceNames.includes(name as typeof palaceNames[number])||!Array.isArray(p.stars)||p.stars.length>50)throw Error('没有读到有效的十二宫资料。');
  const stars=p.stars.map((raw:unknown)=>{if(!raw||typeof raw!=='object')throw Error('星曜格式不正确。');const s=raw as Record<string,unknown>,n=simplify(String(s.name||''));if(!starNames.includes(n))return null;if(s.siHua!=null&&s.siHua!==''&&!['禄','权','科','忌'].includes(simplify(String(s.siHua))))throw Error('四化标记不正确。');return {name:n,...(s.siHua?{siHua:simplify(String(s.siHua)) as ProfileStar['siHua']}:{}),...(typeof s.brightnessRaw==='string'&&/^[庙旺得利平不闲陷地]$/.test(simplify(s.brightnessRaw))?{brightnessRaw:simplify(s.brightnessRaw)}:{})};}).filter((s):s is ProfileStar=>s!==null);
  if(new Set(stars.map(s=>s.name)).size!==stars.length)throw Error('同一宫里有重复星曜，请核对。');
  if(p.branch!==undefined&&(!Number.isInteger(p.branch)||Number(p.branch)<0||Number(p.branch)>11))throw Error('宫位地支不正确。');
  return {name,stars,...(p.branch!==undefined?{branch:Number(p.branch)}:{}),...(p.isShen===true||p.isShenGong===true?{isShen:true}:{})};
}
export function parseProfile(input:unknown,origin:ChartProfile['origin']='file'):ChartProfile{
  if(!input||typeof input!=='object')throw Error('请选择本系统导出的 JSON 命盘文件。');
  const raw=input as Record<string,unknown>;
  const r=(raw.ziwei&&typeof raw.ziwei==='object'?raw.ziwei:raw.chart&&typeof raw.chart==='object'?raw.chart:raw) as Record<string,unknown>;
  if(!Array.isArray(r.palaces)||r.palaces.length<1||r.palaces.length>12)throw Error('文件里没有可用的紫微命盘。');
  const palaces=r.palaces.map(palaceFromUnknown);
  if(new Set(palaces.map(p=>p.name)).size!==palaces.length)throw Error('宫名重复，请检查命盘文件。');
  const branches=palaces.flatMap(p=>p.branch!==undefined?[p.branch]:[]);
  if(new Set(branches).size!==branches.length)throw Error('宫位地支重复，请核对。');
  const placements=palaces.flatMap(p=>p.stars.filter(s=>majorStars.includes(s.name)).map(s=>s.name));
  if(new Set(placements).size!==placements.length)throw Error('同一主星出现在多个宫位，请核对。');
  if(!palaces.some(p=>p.name==='命宫')||!placements.length)throw Error('请至少填入命宫，以及一个宫位的主星。空宫请填“空宫”。');
  const label=typeof raw.label==='string'?raw.label.trim().slice(0,40):'我的命盘';
  return {version:1,kind:'ziwei-profile',label:label||'我的命盘',origin,palaces};
}
export function profileFromChart(chart:ZiweiChart,label='我的命盘'):ChartProfile{return parseProfile({label,palaces:chart.palaces},'system');}
export async function setLinkedProfile(profile:ChartProfile|null){
  if(profile)localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
  else localStorage.removeItem(PROFILE_KEY);
  window.dispatchEvent(new Event(PROFILE_EVENT));
}
export function readLinkedProfile(){
  try{
    const value=JSON.parse(localStorage.getItem(PROFILE_KEY)||'null');
    if(!value)return null;
    return parseProfile(value,value.origin==='image'?'image':value.origin==='system'?'system':'file');
  }catch{return null}
}
export function profileText(p:ChartProfile){return [p.label,...p.palaces.map(g=>`${g.name}${g.name==='命宫'?'':'宫'}：${g.stars.map(s=>s.name+(s.brightnessRaw||'')+(s.siHua?'化'+s.siHua:'')).join('、')||'无主星'}`)].join('\n');}

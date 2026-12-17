'use client';
import {useRef,useState} from 'react';
import type {ZiweiChart} from '@/lib/ziwei/types';
import {BRANCHES} from '@/lib/ziwei/constants';
import {explainPalace,normalizePalace,palaceTitle} from '@/lib/ziwei/local-analysis';
import {palaceReadingCopy} from '@/lib/ziwei/palace-reading-copy';
import {sceneStyle} from './DreamScene';

// Grid cells follow the traditional twelve-branch rim, starting with 子.
const cells=[15,14,13,9,5,1,2,3,4,8,12,16];
export default function PalaceAtlas({chart,toy=false}:{chart:ZiweiChart;toy?:boolean}){
  const [branch,setBranch]=useState(chart.mingGongBranch);
  const noteRef=useRef<HTMLElement>(null),wheelRef=useRef<HTMLDivElement>(null);
  const palace=chart.palaces.find(p=>p.branch===branch)!;
  const notes=toy || process.env.NEXT_PUBLIC_TOY_BUILD==='1' ? [] : explainPalace(chart,palace);
  const opposite=chart.palaces.find(p=>p.branch===(branch+6)%12)!;
  const own=palace.stars.filter(s=>s.type==='major');
  const shown=own.length?own:opposite.stars.filter(s=>s.type==='major');
  const mutations=palace.stars.filter(s=>s.siHua);
  function selectPalace(next:number){
    setBranch(next);
    const top=noteRef.current?.getBoundingClientRect().top;
    if(top!==undefined&&(top>innerHeight-100||top<0))noteRef.current?.scrollIntoView({block:'start'});
  }
  return <section className="palace-atlas" style={sceneStyle('ziwei',toy)} aria-label="十二宫读盘">
    <header><h2>十二宫星盘</h2><p>{chart.birthInfo.timeUnknown?'出生时辰还没确定，这张盘暂按子时排。':(process.env.NEXT_PUBLIC_TOY_BUILD==='1'||toy)?'点选宫格可以查看这一宫的星曜、对宫与三合位置。':'点开「官禄」看看做事的习惯，点开「福德」看看什么最能让你放松。'}</p></header>
    <div ref={wheelRef} className="palace-wheel" role="group" aria-label="十二宫">
      <div className="wheel-core"><strong>{chart.wuxingJuName}</strong><span>命在{BRANCHES[chart.mingGongBranch]} · 身在{BRANCHES[chart.shenGongBranch]}</span></div>
      {chart.palaces.map(p=>{const cell=cells[p.branch];return <button key={p.branch} type="button" aria-label={palaceTitle(p)} aria-pressed={branch===p.branch}
        style={{gridRow:Math.floor((cell-1)/4)+1,gridColumn:(cell-1)%4+1}} onClick={()=>selectPalace(p.branch)}>
        <strong>{p.name}</strong><small>{BRANCHES[p.branch]}{p.isShenGong?' · 身宫':''}</small></button>})}
    </div>
    <article ref={noteRef} className="palace-note" aria-live="polite"><div className="palace-note-head"><h3>{palaceTitle(palace)}</h3>
      <button type="button" onClick={()=>wheelRef.current?.scrollIntoView({block:'start'})}>回到星盘 ↑</button></div>
      <p>{process.env.NEXT_PUBLIC_TOY_BUILD==='1'||toy?'此宫在地支'+BRANCHES[branch]+'位，对面是'+opposite.name+'。':palaceReadingCopy[normalizePalace(palace.name)]}</p>
      <dl><div><dt>{own.length?'这一宫的主星':'本宫没有主星，参考对面宫位的主星'}</dt><dd>{!own.length&&palaceTitle(opposite)+' · '}{shown.map(s=>s.name+(s.brightnessRaw?'（'+s.brightnessRaw+'）':'')).join('、')||'无主星'}</dd></div>
      {mutations.length>0&&<div><dt>本宫生年四化</dt><dd>{mutations.map(s=>s.name+'化'+s.siHua).join('、')}</dd></div>}</dl>
      {notes[1]&&<><h4>{notes[1].title}</h4><p>{notes[1].text}</p>{notes[1].advice&&<p className="palace-advice">{notes[1].advice}</p>}</>}
      <div className="palace-links" aria-label="对宫与三合宫">{[6,4,8].map(offset=>{
        const related=chart.palaces.find(p=>p.branch===(branch+offset)%12)!;
        return <button key={offset} onClick={()=>selectPalace(related.branch)}>{offset===6?'对宫':'三合'} · {related.name}</button>;
      })}</div>
      <details key={branch}><summary>{toy ? '查看星曜详情' : '查看星曜与盘面依据'}</summary>{toy&&<p>{palace.stars.map(s=>s.name).join('、')||'本宫无星曜'}。星名旁的括号标注传统亮度等级；对宫相隔六格，三合宫各相隔四格。</p>}{notes.slice(2).map((n,i)=><section key={i}><h4>{n.title}</h4><p>{n.text}</p></section>)}{!toy && notes[0]?.evidence?.map((e,i)=><section key={'e'+i}><h4>{e.label}</h4><p>{e.text}</p></section>)}</details>
    </article>
  </section>;
}

'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {cyberPrompts} from '@/lib/divination/cyber-prompts';
import {minorArcana} from '@/lib/divination/minor-arcana';
import type {TableRow} from '@/lib/divination/tarot-spreads';
import CardSelfAssessment, {type SpiritSessionProps} from './CardSelfAssessment';

export default function CyberTicket({row, art, share, expanded, invitation, session, setSession}:SpiritSessionProps & {
  row:TableRow; art:(i:number)=>string; share?:(()=>void); expanded:boolean; invitation:ReactNode;
}){
  const [opened,setOpened]=useState(expanded);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(opened&&!expanded)heading.current?.focus({preventScroll:true});
  },[opened,expanded]);
  const minor=minorArcana[row.index-cyberPrompts.length];
  const prompt=minor?{
    title:minor.name+'的小练习',image:minor.symbol,challenge:row.reversed?minor.revAction:minor.upAction,
    reflect:row.reversed?minor.revReflect:minor.upReflect,
  }:cyberPrompts[row.index][row.reversed?'rev':'up'];
  if(!opened)return <section className="ticket-teaser" aria-label="赛博塔罗行动签">
    <div><small>{row.name} · {row.position}的行动签</small><h2>{prompt.title}</h2></div>
    <button type="button" className="ticket-open" onClick={()=>setOpened(true)}>翻开行动签 ↗</button>
  </section>;
  return <section className="cyber-ticket" aria-label="赛博塔罗行动签">
    <div className="ticket-band"><span>赛博塔罗 · 行动签</span><span>{row.slot}</span></div>
    <div className="ticket-head">
      <img src={art(row.index)} className={row.reversed?'is-reversed':undefined} alt=""/>
      <div><small>{row.name} · {row.position}</small><h2 tabIndex={-1} ref={heading}>{prompt.title}</h2></div>
    </div>
      <p className="ticket-image">{process.env.NEXT_PUBLIC_PINE_DECK==='1'?row.symbol:prompt.image}</p>
      <div className="ticket-task"><h3>试一试</h3><p>{prompt.challenge}</p></div>
      <CardSelfAssessment prompt={prompt} art={art} invitation={invitation} session={session} setSession={setSession}/>
      {share && <details className="ticket-secondary"><summary>分享这张行动签</summary><button type="button" onClick={share}>分享牌阵和任务 ↗</button></details>}
  </section>;
}

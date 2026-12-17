'use client';
import { useState } from 'react';
import Link from 'next/link';
import {DreamScene} from '@/components/DreamScene';
import PalaceAtlas from '@/components/PalaceAtlas';
import '@/app/draw/dream.css';
import '@/app/draw/oracles.css';
import '@/app/draw/print.css';
import BirthForm,{type BirthFormState} from '@/components/BirthForm';
import ChartLinkActions from '@/components/ChartLinkActions';
import ChartBoard from '@/components/ChartBoard';
import InsightPanel from '@/components/InsightPanel';
import BaziPanel from '@/components/BaziPanel';
import { natal,birthInfo,today,calendar,recommend,firstDay,lastDay,shiftDay } from '@/shared/core';
import type { BirthInfo, Palace } from '@/lib/ziwei/types';
import './natal-desk.css';

export default function NatalDesk({daily=false,initialDate}:{daily?:boolean;initialDate:string}) {
  const [result,setResult]=useState<ReturnType<typeof natal>>();
  const [selectedPalace, setSelectedPalace] = useState<Palace|null>(null);
  const [draft,setDraft]=useState<BirthFormState>();
  const [date,setDate]=useState(initialDate);
  const [error,setError]=useState('');
  const [sample,setSample]=useState(false);
  const [view,setView]=useState<'ziwei'|'bazi'|'daily'>('daily');
  const generate=(info:BirthInfo,example=false)=>{
    try {
      const next=natal(info);
      setResult(next); setSelectedPalace(null); setSample(example);
      setView(!next.profile?'ziwei':daily?'daily':'bazi');
      window.scrollTo(0,0); setError('');
    } catch { setError('无法生成命盘，请检查出生日期和时间。'); }
  };
  const chart=result?.chart, p=result?.profile;
  const day=calendar(date), guide=p?recommend(p,date):null;
  const cal=<section className="leaf-date">
    <div><b>{date}　{day.weekday}</b><p>农历{day.lunar} · {day.ganzhi}日 · {day.term}</p><small>下个节气　{day.next}</small></div>
    <div className="date-controls">
      <button aria-label="前一天" disabled={date===firstDay} onClick={()=>setDate(shiftDay(date,-1))}>‹</button>
      <input type="date" aria-label="黄历日期" min={firstDay} max={lastDay} value={date} onChange={e=>{if(e.target.validity.valid && e.target.value)setDate(e.target.value)}}/>
      <button aria-label="后一天" disabled={date===lastDay} onClick={()=>setDate(shiftDay(date,1))}>›</button>
      <button onClick={()=>setDate(today())}>今天</button>
    </div>
  </section>;
  return <main className="local-main natal-web desk">
    <nav className="local-nav"><Link href="/">赛博星盘测试</Link><div><Link href="/draw">塔罗</Link><Link href="/knowledge" target="_blank">星曜</Link><Link href="/library" target="_blank">古籍</Link></div></nav>
    {!chart ? <div className="local-form natal-entry">
      <DreamScene kind="ziwei" title={daily?'专属每日黄历':'八字与紫微'} subtitle="四柱 · 十二宫 · 每日小事"/>
      {daily&&cal}
      <p className="local-muted">选好出生时间，就能一起看八字、紫微和每日黄历。生日只在本页计算，刷新后清空。</p>
      <button className="local-button" onClick={()=>generate(birthInfo({year:1994,month:5,day:12,clockHour:8,clockMinute:0},'female'),true)}>查看示例盘与黄历</button>
      <BirthForm privateEntry night={false} initialData={draft} onFormSave={setDraft} onSubmit={generate}/>
      {error&&<p role="alert">{error}</p>}
    </div> : <>
      <div className="desk-top"><b>{sample?'示例盘 · 1994 年 5 月 12 日':'我的命盘'}</b>
        <button onClick={()=>setResult(undefined)}>{sample?'填写我的资料':'修改资料'}</button>
        {!sample&&<button onClick={()=>{setResult(undefined);setDraft(undefined);setSelectedPalace(null)}}>清除本次资料</button>}</div>
      {p?<section className="natal-strip">
        <div>{p.pillars.map((v,i)=><div key={i}><small>{'年月日时'[i]}柱</small><b>{v}</b></div>)}</div>
        <div><p>{p.master}日主 · {p.strength}　用 {p.use} · 喜 {p.like}</p>
        <p>{p.distribution}</p><small>按四干四支本气计 · {p.clock}</small>
        <p>{p.palace} · {chart.wuxingJuName}</p></div>
      </section>:<p>三柱参考　{result?.partial?.join(" · ")}。星盘暂按子时展开。等你问清出生时分，就能补齐第四柱，翻看专属黄历了。</p>}
      {p?.warnings.map(w=><p className="local-muted" key={w}>{w}</p>)}
      <div className="local-tabs" role="group" aria-label="排盘体系">
        {p&&<button aria-pressed={view==='bazi'} onClick={()=>setView('bazi')}>八字依据</button>}
        <button aria-pressed={view==='ziwei'} onClick={()=>setView('ziwei')}>紫微十二宫</button>
        {p&&<button aria-pressed={view==='daily'} onClick={()=>setView('daily')}>专属每日黄历</button>}
      </div>
      {view==='daily'&&guide ? <article className="daily-leaf" aria-live="polite">
        {cal}
        <div className="picks">
          <div><small>颜色</small><b><i style={{background:guide.hex}}/>{guide.color}</b><small>点缀 · {guide.accent}</small></div>
          <div><small>数字</small><b>{guide.number}</b></div>
          <div><small>方位</small><b>{guide.direction}</b></div>
        </div>
        <div className="daily-tips">{guide.tips.map((t,i)=><p key={t}><b>{["配色","数字","方位"][i]}</b>{t}</p>)}</div>
        <h2>适合做的小事</h2><small>{guide.theme}</small>
        {guide.actions.map((a,i)=><p key={a}><em>0{i+1}</em>{a}</p>)}
        <p><small>{guide.less}</small></p>
        <details><summary>看看这些建议是怎么来的</summary>{guide.reasons.map(r=><p key={r}>{r}</p>)}</details>
        <small>{guide.notice}</small>
      </article>:view==='bazi'? <BaziPanel info={chart.birthInfo} snapshot={result?.analysis}/> : <><PalaceAtlas chart={chart}/><div className="local-chart-layout"><details className="local-chart-board"><summary>完整命盘 · 大限与流年</summary><ChartBoard chart={chart} onPalaceSelect={p=>{setSelectedPalace(p);document.getElementById('local-insights')?.scrollIntoView({block:'start'});}} /></details><div id="local-insights"><InsightPanel chart={chart} selectedPalace={selectedPalace} /></div></div></>}
      {!sample&&p&&<ChartLinkActions chart={chart}/>}
    </>}
  </main>;
}

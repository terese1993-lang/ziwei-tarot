'use client';
import {useCallback,useEffect, useRef, useState, type ReactNode} from 'react';
import TarotShuffle from './TarotShuffle';
import {shareToyTarot} from '@/lib/divination/toy-share';
import TarotRibbon from './TarotRibbon';
import CyberTicket from './CyberTicket';
import CardSelfAssessment, {type SpiritSession} from './CardSelfAssessment';
import {spiritIntro} from '@/lib/divination/spirit-copy';
import {DreamScene,sceneStyle} from './DreamScene';
import {randomBelow} from '@/lib/divination/coins';
import type {TarotCard} from '@/lib/divination/tarot';
import {getSpread, parseTable, readSpreadCard, readTable, shuffledDeck, spreads, tableCode, validTable, type SpreadId, type Table} from '@/lib/divination/tarot-spreads';

export const draftKey='mingpan-tarot-login-draft';
type Props={toy?:boolean; makingOf?:ReactNode; footer?:(table:Table,question:string,cyber:boolean,slot:number)=>ReactNode};
export {JournalNav} from './JournalNav';
import {JournalNav} from './JournalNav';
export function TarotTable({toy=false,makingOf,footer}:Props) {
  const pineDeck=process.env.NEXT_PUBLIC_PINE_DECK==='1';
  const artLabel=pineDeck?'原创牌面':'韦特原画';
  const silentQuestion=process.env.NEXT_PUBLIC_TOY_BUILD==='1'||toy;
  const [spreadId,setSpread]=useState<SpreadId>('path'),[deck,setDeck]=useState<TarotCard[]>([]),[picked,setPicked]=useState<number[]>([]);
  const [table,setTable]=useState<Table|null>(null),[shared,setShared]=useState(false),[question,setQuestion]=useState('');
  const [active,setActive]=useState(0),[notice,setNotice]=useState(''),[manual,setManual]=useState('');
  const [cyber,setCyber]=useState(false),[ticketFeedback,setTicketFeedback]=useState(false);
  const [shuffling,setShuffling]=useState(false);
  const bench=useRef<HTMLDivElement>(null);
  const finishShuffle=useCallback(()=>{
    setShuffling(false);
    requestAnimationFrame(()=>{
      const first=bench.current?.querySelector<HTMLButtonElement>('.ribbon-card');
      if(!first)return;
      first.focus({preventScroll:true});
      if(first.getBoundingClientRect().bottom>innerHeight)bench.current?.scrollIntoView({block:'start'});
    });
  },[]);
  const [session,setSession]=useState<SpiritSession>({answers:[],finished:false});
  const init=useRef(false), pickLock=useRef(false), top=useRef<HTMLDivElement>(null);
  const spread=getSpread(spreadId), result=table?readTable(table,silentQuestion?undefined:question,silentQuestion):null, row=result?.rows[active];
  const assetRoot=toy?'./art/':process.env.NEXT_PUBLIC_BASE_PATH+'/toy-full-clean/art/';
  const art=(i:number)=>assetRoot+String(i).padStart(2,'0')+'.webp';
  const backArt=toy?assetRoot+'print-back.webp':process.env.NEXT_PUBLIC_BASE_PATH+'/night/back.png';
  const cardReading=useRef<HTMLElement>(null);
  const answerHeading=useRef<HTMLHeadingElement>(null);
  const [revision,setRevision]=useState<string|null>(null);
  const ticketArea=useRef<HTMLDivElement>(null);
  function openCard(index:number,goToTicket=false){
    setActive(index);
    setNotice('');setManual('');
    (goToTicket?ticketArea.current:cardReading.current)?.scrollIntoView({block:'start'});
  }
  useEffect(()=>{
    if(init.current)return;
    init.current=true;
    const params=new URLSearchParams(location.search);
    const themed=params.get('theme')==='cyber';
    setCyber(themed);
    if(!silentQuestion && params.get('resume')==='tarot') {
      try {
        const draft=JSON.parse(sessionStorage.getItem(draftKey)||'null');
        sessionStorage.removeItem(draftKey);
        const restored=draft?.table??{spread:'one',cards:[draft?.card]};
        if(draft?.expires>Date.now()&&validTable(restored)&&typeof draft.question==='string') {
          setTable(restored);setSpread(restored.spread);setQuestion(draft.question);setCyber(draft.cyber===true);
          if(Number.isInteger(draft.slot)&&draft.slot>=0&&draft.slot<restored.cards.length)setActive(draft.slot);
        } else setNotice('暂存的手记已过期，可以重新抽牌。');
      } catch {setNotice('没有找到暂存的手记。');}
      history.replaceState(null,'',location.pathname);
    } else if(params.has('card')) {
      const received=parseTable(params.get('card'));
      if(received){
        setTable(received);setSpread(received.spread);setShared(true);
        const slot=Number(params.get('slot'));
        if(themed&&Number.isInteger(slot)&&slot>=0&&slot<received.cards.length)setActive(slot);
      }
      else setNotice('这个牌阵链接不完整，可以重新选阵。');
      if(silentQuestion){
        const clean=new URLSearchParams();
        if(received)clean.set('card',tableCode(received));
        if(themed)clean.set('theme','cyber');
        const slot=params.get('slot');
        if(themed&&received&&slot&&/^[0-4]$/.test(slot)&&Number(slot)<received.cards.length)clean.set('slot',slot);
        history.replaceState(null,'',location.pathname+(clean.size?'?'+clean:''));
      }
    }
  },[silentQuestion]);
  function toTop(){top.current?.scrollIntoView({block:'start'});}
  function changeTheme(next:boolean){
    setCyber(next);
    history.replaceState(null,'',location.pathname+(next?'?theme=cyber':''));
  }
  function reset(){
    setRevision(null);
    setTable(null);setDeck([]);setPicked([]);setShared(false);setActive(0);setQuestion('');setManual('');setNotice('');
    changeTheme(cyber);toTop();
  }
  function start(){
    try{setDeck(shuffledDeck(randomBelow));setShuffling(true);setPicked([]);setNotice('');setManual('');toTop();}
    catch {setNotice('洗牌失败，请再试一次。');}
  }
  function pick(i:number){
    if(pickLock.current||picked.includes(i)||table)return;
    const next=[...picked,i];pickLock.current=true;setPicked(next);
    if(next.length===spread.slots.length){setTable({spread:spreadId,cards:next.map(n=>deck[n])});setActive(cyber&&spreadId==='path'?2:0);}
  }
  useEffect(()=>{pickLock.current=false;},[picked]);
  useEffect(()=>{
    if(table && !shared && answerHeading.current){
      answerHeading.current.focus({preventScroll:true});
      answerHeading.current.scrollIntoView({block:'start'});
    }
  },[table,shared]);
  const [inviteFeedback,setInviteFeedback]=useState(false);
  async function share(face:boolean,ticket=false,invite=false){
    if(silentQuestion){
      if(!face || !table)return;
      setNotice('');
      try{setNotice(await shareToyTarot(table));}
      catch(error){if((error as Error).name!=='AbortError')setNotice('分享未完成，可以稍后再试。');}
      return;
    }
    const url=new URL(process.env.NEXT_PUBLIC_BASE_PATH+'/draw/',location.href);
    if(face&&table)url.searchParams.set('card',tableCode(table));
    if(ticket||cyber||invite)url.searchParams.set('theme','cyber');
    if(face&&(ticket||cyber))url.searchParams.set('slot',String(active));
    setTicketFeedback(ticket);setInviteFeedback(invite);
    setManual('');setNotice('');
    try{
      if(navigator.share&&location.protocol!=='file:')await navigator.share({title:'赛博星盘测试 · '+(invite?spiritIntro.title:ticket?'赛博塔罗行动签':face?spread.name:'塔罗牌阵'),url:url.href});
      else if(location.protocol!=='file:'){await navigator.clipboard.writeText(url.href);setNotice('链接已复制。');}
      else setNotice('本地文件仅供试玩，发布后可分享访问链接。');
    }catch(error){if((error as Error).name!=='AbortError'){if(silentQuestion)setNotice('分享未完成，可以稍后再试。');else setManual(url.href);}}
  }
  const feedback=<>{notice&&<p role="status">{notice}</p>}{manual&&!silentQuestion&&<label className="journal-question">复制分享链接<input value={manual} readOnly onFocus={e=>e.target.select()}/></label>}</>;
  const invitation=silentQuestion?null:<div className="spirit-invite"><button type="button" onClick={()=>share(false,false,true)}>{spiritIntro.invite} ↗</button>{inviteFeedback&&feedback}</div>;
  const ticket=row&&<div ref={ticketArea} className="ticket-area">
    <CyberTicket row={row} art={art} expanded={cyber} share={silentQuestion?undefined:()=>share(true,true)} invitation={invitation} session={session} setSession={setSession}/>
    {ticketFeedback&&feedback}
  </div>;
  return <div className={'journal dream-world print-journal'+(cyber?' cyber-world':'')} ref={top} style={{'--deck-print':`url("${backArt}")`} as React.CSSProperties}><JournalNav toy={toy}/>
    <main className="journal-main">
      {!table&&deck.length===0 ? <>
        <DreamScene kind={cyber?'cyber':'tarot'} toy={toy} title={cyber?spiritIntro.title:'塔罗手记'} subtitle={cyber?(pineDeck?'循着梦里的线索做 20 次选择，看看你和哪张牌相呼应。':spiritIntro.intro):pineDeck?'78 张原创塔罗牌':'用 78 张韦特塔罗原画解牌'}/>
        <div className="tarot-themes" role="group" aria-label="塔罗主题">
          <button type="button" aria-pressed={!cyber} onClick={()=>changeTheme(false)}>经典解牌</button>
          <button type="button" aria-pressed={cyber} onClick={()=>changeTheme(true)}>测我的牌灵</button>
        </div>
        {makingOf}
        {cyber&&<div className="spirit-desk cyber-ticket"><CardSelfAssessment art={art} invitation={invitation} session={session} setSession={setSession}/></div>}
        <section className="spread-picker"><h2>{cyber?'也可以抽一组牌':'选择牌阵'}</h2><div className="spread-options">{spreads.map(s=><button key={s.id} className="spread-option" type="button" aria-pressed={spreadId===s.id} onClick={()=>setSpread(s.id)}>
          <span className={'spread-icon layout-'+s.id} aria-hidden="true">{s.slots.map(slot=><i key={slot.name}/>)}</span>
          <span className="spread-title">{s.name}<small>{s.slots.length} 张</small></span><span className="spread-blurb">{s.intro}</span><span className="choice-mark" aria-hidden="true">{s.id===spreadId?'✓':' '}</span>
        </button>)}</div><p className="positions"><strong>牌位</strong>{spread.slots.map(s=>s.name).join(' · ')}</p></section>
        {silentQuestion || pineDeck
          ? <p className="journal-question">{spreadId==='choice'?'把两个选项分别记作 A 和 B，一起看看各自的收获和牵挂。':'在心里轻轻默念一件此刻在意的事，顺着直觉抽牌就好。'}</p>
          : <><label className="journal-question">我的问题 <small>选填，分享时隐藏</small><textarea rows={2} maxLength={300} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="比如：周五面试，我该怎么介绍上一个项目？"/></label>
            {spreadId==='choice'&&<p>给两条路各起个名字，想好哪个是 A、哪个是 B。</p>}</>}
        <button className="journal-primary" onClick={start}>开始抽牌 <span>→</span></button>
      </> : shuffling ? <TarotShuffle onReady={finishShuffle}/> : <section className="pick-stage tarot-room" style={sceneStyle(cyber?'cyber':'tarot',toy)}>
        <header className="spread-dais">
          <button className="journal-back" onClick={table?reset:()=>{setDeck([]);setPicked([]);}}>‹ {shared?'我也来选牌阵':table?'重新选阵':'重选牌阵'}</button>
          <h1>{shared?'朋友的'+spread.name:spread.name}</h1>
          <p className="dais-prompt" aria-live="polite">{table?(cyber?'点一张牌，翻看它的行动签。':'点一张牌，读它在这个位置的含义。'):`第 ${picked.length+1} / ${spread.slots.length} 张 · ${spread.slots[picked.length]?.prompt}`}</p>
          <div className={'slot-strip spread-places'+(table?' table-cards':'')} style={{'--count':spread.slots.length} as React.CSSProperties}>
            {spread.slots.map((slot,i)=>{
              const card=table?.cards[i]??deck[picked[i]];
              const face=card&&readSpreadCard(card);
              return <button key={slot.name} type="button" disabled={!table} className={!table&&i===picked.length?'current':''}
                aria-pressed={table?i===active:undefined} aria-label={face?[slot.name,face.name,face.position].join(' '):slot.name}
                onClick={()=>openCard(i,cyber)}>
                <span className="card-seat">{card?<img className={card.reversed?'is-reversed':''} src={art(card.index)} alt=""/>:<b>✧</b>}</span>
                <strong>{slot.name}</strong><small>{face?.name}</small><small>{face?.position}</small>
              </button>;
            })}
          </div>
        </header>
        {!table&&<div ref={bench} className="draw-bench">
          <h2>为「{spread.slots[picked.length]?.name}」选一张牌</h2>
          <TarotRibbon deck={deck} picked={picked} art={art} backArt={backArt} onPick={pick}/>
        </div>}
      </section>}
      {table&&result&&row&&<section className="journal-result">
        {!silentQuestion&&result.answer&&<section className="question-answer"><h2 ref={answerHeading} tabIndex={-1}>关于你的问题</h2><blockquote>{question.trim()}</blockquote><p>{result.answer}</p>
          {revision===null ? <button type="button" onClick={()=>setRevision(question)}>补充问题，用这组牌再读</button> :
            <form onSubmit={e=>{e.preventDefault();setQuestion(revision.trim());setRevision(null);answerHeading.current?.focus();}}>
              <label className="journal-question">你还想问清什么？<textarea autoFocus rows={3} maxLength={300} value={revision} onChange={e=>setRevision(e.target.value)}/></label>
              <button type="submit" disabled={!revision.trim()}>重新解读</button> <button type="button" onClick={()=>setRevision(null)}>取消</button>
            </form>}
        </section>}
        {ticket}
        {result.rows.length>1&&(result.answer
          ? <details className="synthesis"><summary>这几张牌放在一起怎么看？</summary><p>{result.synthesis}</p></details>
          : <section className="synthesis"><h2>这几张牌放在一起怎么看？</h2><p>{result.synthesis}</p></section>)}
        <article ref={cardReading} className="reading-paper card-commentary" aria-live="polite"><div className="read-title">
          <a href={art(row.index)} target="_blank" rel="noreferrer" aria-label={'放大'+row.name+artLabel}><img className={row.reversed?'is-reversed':undefined} src={art(row.index)} alt={row.name+artLabel} /></a>
          <div><span>{row.slot} · {row.position}</span><h2>{row.name}</h2><p>{row.prompt}</p></div></div>
          <h3>牌面细节</h3><p>{row.symbol}</p><h3>{row.position}怎么读</h3><p>{row.meaning}</p><h3>{silentQuestion && table?.spread==='choice'?'对照自己的选择':'这张牌回答什么？'}</h3><p>{row.inPlace}</p>
          <details className="card-basics"><summary>什么是正位、逆位和牌位？</summary><p>{pineDeck?'牌名朝上时是正位，整张牌旋转半圈时是逆位。牌位是这张牌在牌阵中的位置，例如「行动」提示你思考下一步。':'看牌上的英文牌名：文字朝上是正位，整张牌转过半圈就是逆位。比如「倒吊人」，即使正位，画里的人也是头朝下。牌位指这张牌在回答哪个问题，例如「阻碍」看遇到了什么困难。'}</p></details>
          {result.rows.length===1&&<><h3>这次可以留意</h3><p>{result.synthesis}</p></>}
          {result.rows.length>1&&<button className="next-card" onClick={()=>openCard((active+1)%result.rows.length)}>读{active+1===result.rows.length?'第一':'下一'}张 · {result.rows[(active+1)%result.rows.length].name} →</button>}
        </article>
        {!shared&&footer?.(table,question,cyber,active)}
        {(silentQuestion||!cyber)&&<button className="journal-primary" onClick={()=>share(true)}>{silentQuestion?'分享本次塔罗结果':'分享牌阵与通用解读'} <span>↗</span></button>}
      </section>}
      <div className="journal-tail">{!silentQuestion&&!cyber&&<button onClick={()=>share(false)}>分享空白牌桌 ↗</button>}{process.env.NEXT_PUBLIC_TOY_BUILD!=='1' && !toy && <details><summary>牌库与出处</summary><p>本项目宣白松绿原创牌组，共 22 张大阿尔卡纳与 56 张小阿尔卡纳。</p><a href="https://github.com/LeeBigelow/Tarot-Reading-Web" target="_blank" rel="noreferrer">查阅韦特牌义与其他解牌资料 ↗</a></details>}</div>
      {!inviteFeedback&&(!ticketFeedback||!table)&&feedback}
    </main></div>;
}

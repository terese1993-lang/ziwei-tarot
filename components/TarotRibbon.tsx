'use client';
import {useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {createPortal} from 'react-dom';
import type {TarotCard} from '@/lib/divination/tarot';
type Lamp={edge:number;shadowX:number};
type Flight={index:number;start:DOMRect;end:DOMRect;lamp:Lamp;scrollX:number;scrollY:number};
type Props={deck:TarotCard[];picked:number[];art:(i:number)=>string;backArt:string;onPick:(i:number)=>void};
export default function TarotRibbon({deck,picked,art,backArt,onPick}:Props){
  const root=useRef<HTMLDivElement>(null),ghost=useRef<HTMLDivElement>(null);
  const finger=useRef<{id:number;x:number;y:number;idx:number}|null>(null);
  const busy=useRef(false),suppressClick=useRef(false);
  const [flight,setFlight]=useState<Flight|null>(null);
  const onPickRef=useRef(onPick);onPickRef.current=onPick;
  function lampAt(button:HTMLButtonElement):Lamp{
    const table=root.current!.getBoundingClientRect();
    const card=button.getBoundingClientRect();
    const offset=(table.left+table.width*.65-card.left-card.width/2)/table.width;
    return {edge:Math.max(10,Math.min(90,50+offset*105)),shadowX:-offset*30};
  }
  function take(idx:number,button:HTMLButtonElement){
    if(busy.current||picked.includes(idx))return;
    const slot=root.current?.closest('.pick-stage')?.querySelector('.slot-strip .current b');
    if(!slot)return;
    busy.current=true;
    const end=slot.getBoundingClientRect();
    setFlight({index:idx,start:button.getBoundingClientRect(),end,lamp:lampAt(button),scrollX:window.scrollX,scrollY:window.scrollY});
    const dais=slot.closest('.spread-dais');
    const lastSeat=slot.closest('button')?.nextElementSibling===null;
    if(dais&&(end.top<12||end.bottom>window.innerHeight-12||(lastSeat&&dais.getBoundingClientRect().top<0))){
      const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
      dais.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
    }
  }
  useLayoutEffect(()=>{
    if(!flight||!ghost.current)return;
    const {start,end,index}=flight;
    const x=end.left+end.width/2-start.left-start.width/2,y=end.top+end.height/2-start.top-start.height/2;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration=reduce?65:820;
    const landed=`translate3d(${x}px,${y}px,0) scale(${end.width/start.width},${end.height/start.height})`;
    const tween=ghost.current.animate(reduce?[
      {transform:landed,opacity:.65},{transform:landed,opacity:1}
    ]:[
      {transform:'translate3d(0,0,0) scale(1) rotate(-3deg)'},
      {offset:.4,transform:`translate3d(${x*.4}px,${Math.min(-48,y*.42)}px,0) scale(1.12) rotate(1deg)`},
      {offset:.68,transform:`translate3d(${x*.65}px,${Math.min(-48,y*.52)}px,0) scale(1.16)`},
      {transform:landed}
    ],{duration,easing:'cubic-bezier(.23,.7,.32,1)',fill:'forwards'});
    const finish=()=>{busy.current=false;setFlight(null);onPickRef.current(index);};
    tween.onfinish=finish;
    return ()=>{tween.onfinish=null;tween.cancel();};
  },[flight]);
  function begin(e:PointerEvent<HTMLButtonElement>,idx:number){
    if(!e.isPrimary||e.button!==0||busy.current)return;
    suppressClick.current=false;finger.current={id:e.pointerId,x:e.clientX,y:e.clientY,idx};
    const lamp=lampAt(e.currentTarget);
    e.currentTarget.style.setProperty('--lamp-edge',lamp.edge+'%');
    e.currentTarget.style.setProperty('--cast-x',lamp.shadowX+'px');
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add('gripped');
  }
  function move(e:PointerEvent<HTMLButtonElement>){
    const f=finger.current;if(!f||f.id!==e.pointerId)return;
    const lift=Math.max(-66,Math.min(0,e.clientY-f.y));
    e.currentTarget.style.setProperty('--lift',lift+'px');
    e.currentTarget.style.setProperty('--exposure',String(-lift/66));
  }
  function end(e:PointerEvent<HTMLButtonElement>,cancel=false){
    const f=finger.current;if(!f||f.id!==e.pointerId)return;
    const button=e.currentTarget,dy=e.clientY-f.y,dx=e.clientX-f.x;
    if(!cancel&&dy < -28&&Math.abs(dx)<Math.abs(dy)){suppressClick.current=true;take(f.idx,button);}
    else if(cancel||Math.abs(dx)>12||Math.abs(dy)>12)suppressClick.current=true;
    button.classList.remove('gripped');button.style.removeProperty('--lift');button.style.removeProperty('--exposure');finger.current=null;
  }
  const c=flight&&deck[flight.index];
  return <div ref={root} className="ribbon-wrap">
    <p className="ritual-instruction">左右拨牌，向上抽出一张。也可轻点牌背。</p>
    <div className="deck-scroll"><div className="deck-ribbon">{deck.map((card,i)=><button type="button"
      key={i} className={'ribbon-card'+(flight?.index===i?' leaving':'')}
      disabled={!!flight||picked.includes(i)} aria-label={'选第 '+(i+1)+' 张牌'}
      data-used={picked.includes(i)||undefined} style={{'--tilt':((i%7)-3)*.8+'deg','--deal':Math.min(i,8)*23+'ms'} as CSSProperties}
      onPointerDown={e=>begin(e,i)} onPointerMove={move} onPointerCancel={e=>end(e,true)} onPointerUp={e=>end(e)}
      onClick={e=>{if(!suppressClick.current||e.detail===0)take(i,e.currentTarget);suppressClick.current=false;}}>
      <span className="gilt-back" aria-hidden="true"/></button>)}</div></div>
    {flight&&c&&createPortal(<div ref={ghost} className="card-in-flight print-flight" aria-hidden="true" style={{left:flight.start.left+flight.scrollX,top:flight.start.top+flight.scrollY,width:flight.start.width,height:flight.start.height,'--deck-print':`url("${backArt}")`,'--lamp-edge':flight.lamp.edge+'%','--cast-x':flight.lamp.shadowX+'px'} as CSSProperties}>
      <div className="turning-card"><span className="gilt-back"/><span className="turned-face"><img src={art(c.index)} style={{transform:c.reversed?'rotate(180deg)':undefined}} alt=""/></span></div></div>,document.body)}
  </div>;
}

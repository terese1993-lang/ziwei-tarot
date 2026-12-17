'use client';
import {useEffect,useRef,type CSSProperties} from 'react';

export default function TarotShuffle({onReady}:{onReady:()=>void}) {
  const stage=useRef<HTMLElement>(null);
  useEffect(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const finish=()=>onReady();
    if(reduced.matches){finish();return;}
    stage.current?.scrollIntoView({block:'center'});
    const timer=window.setTimeout(finish,1700);
    reduced.addEventListener('change',finish);
    return ()=>{clearTimeout(timer);reduced.removeEventListener('change',finish);};
  },[onReady]);
  return <section className="shuffle-table" aria-label="洗牌" ref={stage}>
    <h2 role="status">正在洗牌</h2>
    <div className="shuffle-packets" aria-hidden="true">
      {Array.from({length:12},(_,i)=>{
        const side=i%2===0?-1:1;
        return <i key={i} style={{'--split':(side*56)+'px','--angle':(side*15)+'deg','--edge':(-i*.65)+'px','--lag':(i*24)+'ms'} as CSSProperties}/>;
      })}
    </div>
    <button type="button" onClick={onReady}>跳过洗牌</button>
  </section>;
}

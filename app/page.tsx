'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { calendar, today } from '@/shared/core';
import entries from '@/shared/core/navigation.json';
import './home-mobile.css';

export default function HomePage() {
  const [date,setDate]=useState<string>();
  useEffect(()=>{ setDate(today()); const tick=setInterval(()=>setDate(today()),30000);return ()=>clearInterval(tick); },[]);
  if(!date)return <main className="account-opening">赛博星盘测试 · 正在打开…</main>;
  const day=calendar(date);
  const [year,month,dayNumber]=day.date.split('-');
  return <main className="observatory">
    <header><Link className="brand" href="/">赛博星盘测试</Link><nav><Link href="/library">古籍</Link><Link href="/account">我的手记</Link></nav></header>
    <Link className="sky-almanac" href="/daily" aria-label="打开今日黄历">
      <span>{year} 年　{Number(month)} 月　{day.weekday}</span>
      <h1>{dayNumber}<small>{day.term}</small></h1>
      <p>农历{day.lunar}　·　{day.ganzhi}日</p>
      <b>翻开我的黄历　→</b>
    </Link>
    <section className="night-doors">
      {entries.map(({name,detail,href},i)=><Link key={href} href={href}>
        <img src={process.env.NEXT_PUBLIC_BASE_PATH+'/night/'+i+'.png'} alt="" width="64" height="64"/>
        <div><h2>{name}</h2><p>{detail}</p></div><span>›</span>
      </Link>)}
    </section>
    <footer><Link href="/knowledge">查星曜</Link><Link href="/sources">出处与许可</Link><Link href="/privacy">数据说明</Link><Link href="/terms">使用说明</Link></footer>
  </main>;
}

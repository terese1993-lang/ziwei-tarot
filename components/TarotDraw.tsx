'use client';
import {useState} from 'react';
import {TarotTable} from './TarotTable';
import {saveText} from '@/lib/divination/coins';
import {tableText} from '@/lib/divination/tarot-spreads';
export default function TarotDraw(){

  const [error,setError]=useState('');
  return <TarotTable footer={(table,question)=><div className="journal-tools">

    <button onClick={()=>{try{saveText('塔罗手记.txt',[question,tableText(table,question)].filter(Boolean).join('\n\n'))}catch{setError('下载失败，请检查浏览器权限。')}}}>下载手记</button>{error&&<p role="status">{error}</p>}
  </div>}/>;
}

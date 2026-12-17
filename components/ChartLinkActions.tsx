'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { profileFromChart, setLinkedProfile } from '@/lib/divination/profile';
import { saveText } from '@/lib/divination/coins';
import type { ZiweiChart } from '@/lib/ziwei/types';
import './chart-link-actions.css';
export default function ChartLinkActions({chart}:{chart:ZiweiChart}){
  const router=useRouter(),[error,setError]=useState('');
  return <div className="chart-link-actions"><button onClick={async()=>{try{await setLinkedProfile(profileFromChart(chart));router.push('/account');}catch{setError('命盘没有关联成功，请再试一次。');}}}>保存命盘到手记 →</button><button onClick={()=>saveText('命盘关联.json',JSON.stringify(profileFromChart(chart),null,2))}>导出命盘文件 ↓</button>{error&&<p role="alert">{error}</p>}</div>;
}

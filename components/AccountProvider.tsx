'use client';
import {useEffect,useState} from 'react';

export default function AccountProvider({children}:{children:React.ReactNode}){
  const [ready,setReady]=useState(false);
  useEffect(()=>{setReady(true)},[]);
  return ready?children:<div className="account-opening">赛博星盘测试 · 正在打开…</div>;
}

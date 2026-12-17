'use client';
import { useEffect, useState } from 'react';
import NatalDesk from '@/components/NatalDesk';
import { today } from '@/shared/core';

export default function Page() {
  const [date,setDate]=useState<string>();
  useEffect(()=>setDate(today()),[]);
  if(!date)return null;
  return <NatalDesk daily initialDate={date}/>;
}

'use client';
import { useEffect, useState } from 'react';
import { PROFILE_EVENT, PROFILE_KEY, readLinkedProfile, type ChartProfile } from '@/lib/divination/profile';
export function useLinkedProfile(){
  const [profile,setProfile]=useState<ChartProfile|null>(null);
  useEffect(()=>{const refresh=()=>setProfile(readLinkedProfile());const storage=(event:StorageEvent)=>{if(event.key===PROFILE_KEY||event.key===null)refresh();};refresh();window.addEventListener(PROFILE_EVENT,refresh);window.addEventListener('storage',storage);return()=>{window.removeEventListener(PROFILE_EVENT,refresh);window.removeEventListener('storage',storage);};},[]);
  return profile;
}

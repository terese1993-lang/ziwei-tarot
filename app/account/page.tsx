'use client';
import Link from 'next/link';
import { useLinkedProfile } from '@/components/useLinkedProfile';
import { profileText, setLinkedProfile } from '@/lib/divination/profile';
import { saveText } from '@/lib/divination/coins';
export default function Account(){
  const profile=useLinkedProfile();
  return <main className="account-page"><header className="account-header"><Link href="/">赛博星盘测试</Link><Link href="/chart">八字紫微</Link></header>
  <section className="account-card"><h1>我的手记</h1><p>命盘保存在当前浏览器。塔罗手记可以在抽牌后下载。</p>
  {profile?<><pre style={{whiteSpace:"pre-wrap"}}>{profileText(profile)}</pre><button className="account-primary" onClick={()=>saveText("命盘.json",JSON.stringify(profile,null,2))}>导出命盘</button><button className="account-text-button" onClick={()=>setLinkedProfile(null)}>解除关联</button></>:<Link className="account-primary" href="/chart">去排盘</Link>}</section></main>;
}

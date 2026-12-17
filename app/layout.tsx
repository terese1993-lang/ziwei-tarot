import type { Metadata } from 'next';
import './globals.css';
import './night.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import AccountProvider from '@/components/AccountProvider';
import './account/account.css';
export const metadata: Metadata = { title: { default: '赛博星盘测试', template: '%s · 赛博星盘测试' }, description: '紫微与八字、专属每日黄历、原创塔罗和牌灵。' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="zh-CN" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "(function(){try{var t=localStorage.getItem('ziwei-theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){}})();" }}/></head><body style={{'--night-sky':"url('"+process.env.NEXT_PUBLIC_BASE_PATH+"/night/sky.png')"} as React.CSSProperties} className="min-h-screen"><ThemeProvider><AccountProvider>{children}</AccountProvider></ThemeProvider></body></html>;
}

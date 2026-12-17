import Link from 'next/link';
import { STAR_DESCRIPTIONS } from '@/lib/ziwei/constants';
export const metadata = { title: '星曜资料 · 紫微斗数本地版' };
export default function KnowledgePage() {
  return <main className="local-home"><nav className="local-nav"><Link href="/chart">← 返回排盘</Link><Link href="/library">古籍资料库</Link></nav><h1>十四主星资料</h1><p className="local-lead">每颗主星都有自己的特点。想多读一点，可以从星名下方翻到古籍原文。</p><div className="local-feature-grid">{Object.entries(STAR_DESCRIPTIONS).map(([name, item]) => <section className="local-card" key={name}><h2>{name}</h2><p>{item.keywords.replaceAll('·', ' · ')}</p><p className="local-muted">五行：{item.element} · 传统分类：{item.nature}</p><Link href={'/library/search?q=' + encodeURIComponent(name)}>查阅{name}原文 →</Link></section>)}</div></main>;
}

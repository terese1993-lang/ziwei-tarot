import Link from 'next/link';
import { ALL_BOOKS, TOTAL_PARAGRAPHS } from '@/lib/classics';
import LibrarySearch from './LibrarySearch';
export const metadata = { title: '命理文献资料库 · 本地版', description: '带来源的古籍转录与整理资料检索。' };
export default function LibraryPage() {
  return <main className="local-home"><nav className="local-nav"><Link href="/chart">← 返回排盘</Link><Link href="/sources">来源与整理记录</Link></nav><h1>命理文献资料库</h1><p className="local-lead">{ALL_BOOKS.length} 份资料 · {TOTAL_PARAGRAPHS.toLocaleString('zh-CN')} 个条目。区分网站转录、分块文本和整理说明。</p><LibrarySearch/><div className="local-feature-grid">{ALL_BOOKS.map(book => <section className="local-card" key={book.slug}><p className="local-eyebrow">{book.sourceKind ?? '上游整理说明'}</p><h2>{book.title}</h2><p>{book.intro}</p><p className="local-muted">{book.chapters.length} 章／分组 · {book.chapters.reduce((sum,c)=>sum+c.paragraphs.length,0)} 条 · 未校勘</p><Link href={'/library/' + book.slug}>查看目录 →</Link></section>)}</div></main>;
}

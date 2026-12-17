import Link from 'next/link';
import manifest from '@/third_party/integration-manifest.json';
export default function SourcesPage() {
  return <main className="local-home"><nav className="local-nav"><Link href="/chart">← 返回排盘</Link><Link href="/library">文献检索</Link></nav><h1>来源与整合范围</h1><p className="local-lead">这里收录了排盘方法、原创牌组和古籍资料的来历。</p>
    <section className="local-card"><h2>采用的内容</h2><p>6tail/lunar-javascript：四柱与节气计算。原来的紫微算法继续用于紫微命盘。</p><p>bazi-pro：藏干、十神、十二长生、三项基础评分和120组调候查表。已改写为浏览器本地计算，并逐项显示证据。</p><p>bazi-wiki：四部网站转录文本；bazi-pro：子平真诠与穷通宝鉴分块文本。保留来源和条目号，不导入无出处的自动概要作为原典。</p></section>
    <section className="local-section"><h2>宫位解读</h2><p>参考 <a href="https://github.com/Renhuai123/nihai-tianji-corpus">天纪课程整理</a>。相关改编资料按 CC BY-NC-SA 4.0 共享。本版不包含课程原文库。</p></section>
    <section className="local-section"><h2>专属每日黄历</h2><p>四柱按出生时分排算，统计四干与四支本气。普通格按扶抑法给出喜用参考，结合日干、日支和节气，选出配色、河图数字和方位。当天的地支对应本命十二宫，配合日干四化、日支关系和命宫主星选择小事。配色、小事和文字由我们根据这些线索整理，方便你安排日常。</p></section><section className="local-section"><h2>原创塔罗</h2><p>宣白松绿原创插画共 78 张，含 22 张大阿尔卡纳与 56 张小阿尔卡纳。保留单牌、三牌、五牌和 20 题牌灵测试。牌义与牌阵资料可见 <a href="https://github.com/LeeBigelow/Tarot-Reading-Web">Tarot-Reading-Web</a>。</p></section><section className="local-section"><h2>怎样看八字强弱</h2><p>月令、地支根气和印比生扶分别给出线索。十二长生和季节旺相分开看，喜用按普通格扶抑法推演。地支关系展示相合、相冲和三合组合。</p></section>
    <section className="local-section"><h2>固定的源码版本</h2>{manifest.sources.map(s => <p key={s.repository}><a href={s.repository} target="_blank" rel="noreferrer">{s.repository}</a><br/><code>{s.commit}</code><br/>{s.license}</p>)}<p>bazi-pro 的 MIT 许可证及 bazi-wiki 的许可声明已随本地文件保留在 third_party。原紫微项目和历法库的许可保留不变。</p></section>
    <section className="local-section"><h2>文献整理记录</h2><p>清除播放器等噪声 {manifest.cleaning.noiseLinesRemoved} 行，移除相邻重复 {manifest.cleaning.duplicateParagraphsRemoved} 处、目录碎片 {manifest.cleaning.tocChunksRemoved} 条。以下为整理后的实际数量，未宣称全本或完整校勘。</p><table className="bazi-table"><thead><tr><th>资料</th><th>章节／分组</th><th>条目</th></tr></thead><tbody>{manifest.books.map(b => <tr key={b.slug}><td><Link href={`/library/${b.slug}`}>{b.title}</Link></td><td>{b.chapters}</td><td>{b.paragraphs}</td></tr>)}</tbody></table></section>
  </main>;
}


'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { BirthInfo } from '@/lib/ziwei/types';
import { analyzeBazi, baziReport, type BaziAnalysis, type TimeStandard } from '@/lib/bazi/analyze';

export default function BaziPanel({ info, snapshot }: { info: BirthInfo; snapshot?: BaziAnalysis }) {
  const [standard, setStandard] = useState<TimeStandard>('solar');
  if (!info.origInput || info.timeUnknown) return <section className="local-card"><h2>八字需要准确钟表时间</h2><p>等你知道了出生时分，回来补上就能看完整四柱。</p></section>;
  const a = snapshot ?? analyzeBazi(info, standard);
  const save = () => {
    const url = URL.createObjectURL(new Blob([baziReport(a)], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = '八字-本地依据报告.txt'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="local-card bazi-panel" aria-label="八字依据">
    <div className="local-panel-heading"><div><h2>八字 · 排盘与判断依据</h2><p className="local-muted">从出生的时节、地支里的根气和身边的生扶，读懂你的四柱。</p></div><button className="local-button" onClick={save}>导出八字报告</button></div>
    <div className="bazi-clock">{snapshot ? <p>报告采用：{a.standard === 'solar' ? '真太阳时' : '北京时间'}</p> : <label>八字日时采用<select aria-label="八字时标" value={standard} onChange={e => setStandard(e.target.value as TimeStandard)}><option value="solar">真太阳时</option><option value="civil">北京时间</option></select></label>}<p>原始钟表：{a.inputClock} · {info.province} {info.city} · {info.gender === 'female' ? '女' : '男'}</p><p>当前采用：{a.selectedClock}{a.standard === 'solar' && `（总校正 ${a.correction.toFixed(2)} 分钟）`}</p><p className="local-muted">年、月柱按出生瞬间的节气边界；日柱按午夜 00:00 换日。紫微仍按自己的晚子时口径起盘。</p></div>
    {a.warnings.map(w => <p className="local-notice" key={w}>{w}</p>)}
    {a.changedPillars && <p>北京时间：{a.civilPillars.join('　')}<br/>真太阳时：{a.solarPillars.join('　')}</p>}
    <div className="bazi-pillars">{a.pillars.map(p => <article key={p.position}><h3>{p.position}</h3><strong>{p.ganzhi}</strong><p>{p.tenGod}</p><div>{p.hidden.map(h => <p key={h.stem}>{h.stem} · {h.qi} · {h.tenGod}</p>)}</div></article>)}</div>
    <section className="local-section"><h3>日主{a.dayMaster}{a.element}：先看这些事实</h3><p>{a.synthesis}</p><div className="bazi-facts"><article><h4>月令与季节</h4><p>{a.pillars[1].branch}月，{a.season}季；{a.element}为「{a.seasonStatus}」。</p><p className="local-muted">这里按月令看季节，辰、戌、丑、未四个月归在季土。</p></article><article><h4>地支根气</h4><p>{a.roots.length ? a.roots.map(r => `${r.label}（${r.detail}）`).join('；') : '四支藏干中没有与日主同五行的根。'}</p><p className="local-muted">根与印星生扶分开统计；不把印旺直接当作日主有根。</p></article><article><h4>印比生扶</h4><p>{a.support.map(r => `${r.label}（${r.detail}）`).join('；') || '未见印比生扶条目。'}</p></article></div></section>
    <section className="local-section"><h3>参考评分：{a.referenceVerdict}</h3><p>这份判断结合了月令、地支根气与印比生扶。</p><table className="bazi-table"><thead><tr><th>项目</th><th>结果</th><th>说明</th></tr></thead><tbody><tr><td>十二长生</td><td>{a.stage} · {a.stageScore}</td><td>看日主在出生月份所处的阶段。</td></tr><tr><td>同五行根气</td><td>{a.rootScore}</td><td>本气1、中气0.6、余气0.3，按柱累计。</td></tr><tr><td>印比生扶</td><td>{a.supportScore}</td><td>近天干2、年干1；藏干1／0.5／0.3。</td></tr></tbody></table><details><summary>评分范围与取舍</summary><p>这三项各自反映一个侧面。比如藏干既能给日主扎根，也能带来生扶，所以这里分开看。</p></details><Link href="/library/search?q=得时不旺" target="_blank">阅读得时、根气与旺衰的资料 →</Link></section>
    <section className="local-section"><h3>调候查表与原文参照</h3><p>按作者的「{a.climate.query}」查表，列出：{a.climate.stems.join('、')}。</p><p>{a.climate.presence.join('；')}。</p><p className="local-muted">传统调候看出生月份的寒暖燥湿，下面是对应的古籍条文。</p><Link href={`/library/search?q=${encodeURIComponent(a.climate.query)}`} target="_blank">查阅{a.climate.query}条文 →</Link></section>
    <section className="local-section"><h3>合冲组合</h3>{a.relations.length ? a.relations.map((r, i) => <p key={i}><strong>{r.label}</strong>：{r.detail}</p>) : <p>这组四柱里没有出现六合、六冲或三合的组合。</p>}</section>
    <footer className="local-section local-muted">历法：lunar-javascript；藏干、十神、参考评分、调候表：bazi-pro 的选定模块。文献来自清理后的转录文本。<Link href="/sources" target="_blank">查看来源、许可和保留范围 →</Link></footer>
  </section>;
}

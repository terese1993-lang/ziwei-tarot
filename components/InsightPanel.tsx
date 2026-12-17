'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Palace, ZiweiChart } from '@/lib/ziwei/types';
import { LOCAL_TOPICS, explainPalace, explainTopic, exportLocalReport, getLocalPatterns, palaceTitle, type Explanation, type LocalTopic } from '@/lib/ziwei/local-analysis';

function Sections({ items }: { items: Explanation[] }) {
  return <>{items.map((item, index) => <section className="local-section" key={item.title + index}>
    <h3>{item.title}</h3>{item.text.split(/\n\n+/).map((text, i) => <p key={i}>{text}</p>)}
    {item.advice && <div className="reading-action"><strong>可以这样做</strong><p>{item.advice}</p></div>}
    <details className="reading-evidence"><summary>查看依据</summary>
      {item.evidence?.length ? <dl>{item.evidence.map((e, i) => <div key={i}><dt>{e.label}</dt><dd>{e.text.split('\n').map((line, n) => <p key={n}>{line}</p>)}</dd></div>)}</dl> : <p>{item.source}</p>}
      {!!item.references?.length && <div className="reading-source-links">{item.references.map(ref => <Link key={ref.href} href={ref.href} target="_blank" rel="noreferrer">{ref.title} ↗</Link>)}</div>}
    </details>
  </section>)}</>;
}
export default function InsightPanel({ chart, selectedPalace }: { chart: ZiweiChart; selectedPalace?: Palace | null }) {
  const [topic, setTopic] = useState<LocalTopic | 'palace' | 'patterns'>('overview');
  const [chosenBranch, setChosenBranch] = useState(chart.mingGongBranch);
  const [lastSelected, setLastSelected] = useState(selectedPalace);
  if (selectedPalace !== lastSelected) {
    setLastSelected(selectedPalace);
    if (selectedPalace) { setChosenBranch(selectedPalace.branch); setTopic('palace'); }
  }
  const palace = chart.palaces.find(p => p.branch === chosenBranch) ?? chart.palaces[0];
  const patterns = topic === 'patterns' ? getLocalPatterns(chart) : [];
  const items = topic === 'patterns' ? [] : topic === 'palace' ? explainPalace(chart, palace) : explainTopic(chart, topic);
  const sourcePalace = topic === 'palace' ? palace : chart.palaces.find(p => p.name === LOCAL_TOPICS.find(t => t.key === topic)?.palace) ?? chart.palaces.find(p => p.branch === chart.mingGongBranch)!;
  const ownStars = sourcePalace.stars.filter(s => s.type === 'major');
  const sourceStars = ownStars.length ? ownStars : chart.palaces.find(p => p.branch === (sourcePalace.branch + 6) % 12)?.stars.filter(s => s.type === 'major') ?? [];
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportLocalReport(chart)], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = '紫微斗数-本地解读.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <aside className="local-card" aria-label="命盘解读">
    <div className="local-panel-heading"><div><h2>《天纪》命盘解读</h2><p className="local-muted">先看整盘，再读性格、工作与关系。每段都可以展开查看盘面和判断理由。</p></div><button onClick={save} className="local-button">导出解读</button></div>
    <div className="local-tabs" role="group" aria-label="解读主题">
      {LOCAL_TOPICS.map(t => <button key={t.key} aria-pressed={topic === t.key} onClick={() => setTopic(t.key)}>{t.label}</button>)}
      <button aria-pressed={topic === 'palace'} onClick={() => setTopic('palace')}>十二宫</button>
      <button aria-pressed={topic === 'patterns'} onClick={() => setTopic('patterns')}>格局</button>
    </div>
    {topic === 'palace' && <label className="local-select-label">选择宫位<select value={chosenBranch} onChange={e => setChosenBranch(Number(e.target.value))}>{chart.palaces.map(p => <option key={p.branch} value={p.branch}>{palaceTitle(p)}</option>)}</select></label>}
    <div aria-live="polite"><Sections items={items} />
      {topic === 'patterns' && <><p className="local-muted">这里列出了盘面上相互呼应的星曜组合，展开可以看它们的来历。</p>{!patterns.length && <p>这张盘可以从命宫主星和对宫的关系读起。</p>}{patterns.map(p => <section className="local-section" key={p.name}>
        <h3>{p.name}</h3><p>{p.description}</p>
        {p.conditions && <dl><dt>满足条件</dt><dd>{p.conditions.required.join('；')}</dd>{!!p.conditions.bonus?.length && <><dt>加分条件</dt><dd>{p.conditions.bonus.join('；')}</dd></>}{!!p.conditions.breaking?.length && <><dt>破格提示</dt><dd>{p.conditions.breaking.join('；')}</dd></>}</dl>}
        <p className="local-muted">规则标注出处：{p.source ?? 'patterns.ts'}</p>
      </section>)}</>}
    </div>
    <section className="local-section"><h3>查阅古籍</h3><p className="local-muted">查看这些主星在古籍中的记载。</p><div className="local-tabs">{sourceStars.map(s => <Link key={s.name} href={'/library/search?q=' + encodeURIComponent(s.name)} target="_blank" rel="noreferrer">{s.name}条目</Link>)}<Link href="/library" target="_blank" rel="noreferrer">全部古籍</Link></div></section>
  </aside>;
}

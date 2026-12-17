'use client';
import { useRef, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { cyberPrompts, type CyberPrompt } from '@/lib/divination/cyber-prompts';
import { playBand, traits } from '@/lib/divination/mini-ipip';
import type { TraitKey } from '@/lib/divination/mini-ipip-copy';
import {
  spiritAssessmentCopy,
  spiritCards,
  spiritDimensionCopy,
  spiritIntro,
} from '@/lib/divination/spirit-copy';
import { pineCardScenes, pineSpiritReadings } from '@/lib/divination/pine-card-scenes';
import { matchSpirit } from '@/lib/divination/spirit-match';
import {
  scoreSpiritScenarios,
  spiritScenarios,
} from '@/lib/divination/spirit-scenarios';

export type SpiritSession = { answers: number[]; finished: boolean };
export type SpiritSessionProps = {
  session: SpiritSession;
  setSession: Dispatch<SetStateAction<SpiritSession>>;
};

export default function CardSelfAssessment({
  prompt,
  art,
  invitation,
  session,
  setSession,
}: SpiritSessionProps & {
  prompt?: CyberPrompt;
  art: (index: number) => string;
  invitation: ReactNode;
}) {
  const { answers } = session;
  const total = spiritScenarios.length;
  const [step, setStep] = useState(session.finished ? total : -1);
  const [trait, selectTrait] = useState<TraitKey>('social');
  const [reviewing, setReviewing] = useState(false);
  const detail = useRef<HTMLDivElement>(null);
  const questionCard = useRef<HTMLFieldSetElement>(null);
  const resultTitle = useRef<HTMLHeadingElement>(null);
  const scoreTitle = useRef<HTMLHeadingElement>(null);

  const scores = step === total ? scoreSpiritScenarios(answers) : null;
  const copy = scores && spiritDimensionCopy[trait][playBand(scores[trait])];
  const match = scores ? matchSpirit(scores) : null;
  const spirit = match === null ? null : spiritCards[match];
  const action = prompt ?? (match === null ? null : cyberPrompts[match].up);
  const current = step >= 0 && step < total ? spiritScenarios[step] : null;
  const picked = current ? answers[step] : undefined;
  const answeredCount = spiritScenarios.filter(
    (_, i) => Number.isInteger(answers[i]) && answers[i] >= 1 && answers[i] <= 5,
  ).length;

  function choose(value: number) {
    setSession(previous => {
      const next = previous.answers.slice();
      next[step] = value;
      return { ...previous, answers: next };
    });
  }

  function openQuestions(mode: 'start' | 'review' | 'restart') {
    setReviewing(mode === 'review');
    if (mode === 'restart') {
      setSession({ answers: [], finished: false });
      selectTrait('social');
    }
    const resumeIndex = spiritScenarios.findIndex((_, i) => !answers[i]);
    setStep(mode === 'start' ? (resumeIndex === -1 ? total - 1 : resumeIndex) : 0);
    requestAnimationFrame(() => {
      questionCard.current?.focus({ preventScroll: true });
      questionCard.current?.scrollIntoView({ block: 'start' });
    });
  }

  function showResults() {
    setSession(previous => ({ ...previous, finished: true }));
    setReviewing(false);
    setStep(total);
    requestAnimationFrame(() => {
      resultTitle.current?.focus({ preventScroll: true });
      resultTitle.current?.scrollIntoView({ block: 'start' });
    });
  }

  function showTrait(key: TraitKey) {
    selectTrait(key);
    detail.current?.focus({ preventScroll: true });
    detail.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="card-assessment" aria-label="牌灵情境测试">
      {step < 0 ? (
        <>
          {prompt && (
            <>
              <h3>{spiritIntro.title}</h3>
              <p>{spiritIntro.intro}</p>
            </>
          )}
          <p style={{ fontSize: 14, color: 'var(--muted, #4c6659)' }}>{spiritAssessmentCopy.entryHint}</p>
          <button type="button" className="spirit-start" onClick={() => openQuestions('start')}>
            {answeredCount > 0 && answeredCount < total
              ? `继续情境测试（已完成 ${answeredCount} / ${total} 题）`
              : spiritIntro.start}
          </button>
          {invitation}
        </>
      ) : scores && copy && match !== null && spirit && action ? (
        <>
          <div className="spirit-result">
            <h3 ref={resultTitle} tabIndex={-1}>
              你的牌灵是「{spirit.name}」
            </h3>
            <p style={{ fontSize: 14, color: 'var(--muted, #4c6659)' }}>{spiritAssessmentCopy.resultLead}</p>
            <div className="spirit-portrait">
              <img src={art(match)} alt={spirit.name + (process.env.NEXT_PUBLIC_PINE_DECK==='1'?'的原创牌面':'的韦特原画')} />
              <p>{process.env.NEXT_PUBLIC_PINE_DECK==='1' && match!==null ? pineCardScenes[match]+pineSpiritReadings[match] : spirit.portrait}</p>
            </div>
            <h4>牌灵给你的小任务</h4>
            <p>{spirit.tryIt}</p>
            {invitation}
          </div>
          <h3 ref={scoreTitle} tabIndex={-1}>
            {spiritAssessmentCopy.dimensionsTitle}
          </h3>
          <p>{spiritAssessmentCopy.dimensionsIntro}</p>
          <div className="trait-results">
            {traits.map(key => (
              <button
                key={key}
                type="button"
                aria-pressed={key === trait}
                onClick={() => showTrait(key)}
              >
                <span>{spiritDimensionCopy[key].label}</span>
                <span className="trait-track" aria-hidden="true">
                  <i style={{ width: scores[key] * 5 + '%' }} />
                </span>
                <strong>{scores[key]} / 20</strong>
              </button>
            ))}
          </div>
          <div
            className="trait-reading"
            ref={detail}
            tabIndex={-1}
            aria-label={spiritDimensionCopy[trait].label + '的玩法'}
          >
            <h4>
              {spiritDimensionCopy[trait].label} · {action.title}
            </h4>
            <h5>这次怎么玩</h5>
            <p>{copy.experiment}</p>
            <div className="trait-observation">
              <h5>做完想一想</h5>
              <p>{action.reflect}</p>
            </div>
            {!prompt && (
              <details>
                <summary>看这张牌的行动签</summary>
                <p>{action.challenge}</p>
              </details>
            )}
            <h5>{spiritAssessmentCopy.tendencyHeading}</h5>
            <p>{copy.reading}</p>
            <button
              type="button"
              onClick={() => {
                scoreTitle.current?.focus({ preventScroll: true });
                scoreTitle.current?.scrollIntoView({ block: 'start' });
              }}
            >
              换个维度
            </button>
          </div>
          <button type="button" onClick={() => openQuestions('review')}>
            回看 20 题答案
          </button>{' '}
          <button type="button" onClick={() => openQuestions('restart')}>
            重新测一次
          </button>
        </>
      ) : current ? (
        <fieldset ref={questionCard} tabIndex={-1}>
          <legend aria-live="polite">
            第 {step + 1} / {total} 题 · {current.theme}情境
          </legend>
          <div
            aria-hidden="true"
            style={{
              height: 4,
              background: '#d6d5bf',
              borderRadius: 999,
              overflow: 'hidden',
              marginBottom: 10,
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${((step + 1) / total) * 100}%`,
                background: 'var(--gold, #476b58)',
              }}
            />
          </div>
          {reviewing && (
            <label className="review-jump">
              跳到题目{' '}
              <select value={step} onChange={event => setStep(Number(event.target.value))}>
                {spiritScenarios.map((item, i) => (
                  <option key={item.id} value={i}>
                    {i + 1} · {item.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h3 id="self-item" className="scenario-question">
            {current.scene}
          </h3>
          <div className="scenario-actions" role="group" aria-labelledby="self-item">
            {current.options.map((action, i) => (
              <button type="button" key={action} aria-pressed={picked === i + 1} onClick={() => choose(i + 1)}>
                {action}
              </button>
            ))}
          </div>
          <div className="assessment-steps">
            {reviewing ? (
              <button type="button" onClick={showResults}>
                返回结果
              </button>
            ) : (
              <>
                <button type="button" onClick={() => setStep(step - 1)}>
                  {step ? '上一题' : '返回'}
                </button>
                <button
                  type="button"
                  disabled={!picked}
                  onClick={() => (step === total - 1 ? showResults() : setStep(step + 1))}
                >
                  {step === total - 1 ? '揭晓我的牌灵' : '下一题'}
                </button>
              </>
            )}
          </div>
        </fieldset>
      ) : null}
      <details>
        <summary>{spiritAssessmentCopy.methodTitle}</summary>
        {spiritAssessmentCopy.methodParagraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </details>
    </section>
  );
}

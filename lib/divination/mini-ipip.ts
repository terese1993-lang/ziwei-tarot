import type { TraitKey, TraitBand } from './mini-ipip-copy';

export const traits: readonly TraitKey[] = ['social', 'empathy', 'order', 'sensitivity', 'imagination'];

// Original Mini-IPIP order. The last field marks reverse-scored items.
export const items: readonly (readonly [TraitKey, string, boolean])[] = [
  ['social', '聚会时，我常是活跃气氛的人。', false],
  ['empathy', '我会体谅别人的感受。', false],
  ['order', '有杂事要做，我通常很快就会做完。', false],
  ['sensitivity', '我的心情常常起起伏伏。', false],
  ['imagination', '我能在脑海里想出很生动的画面。', false],
  ['social', '我平时话不多。', true],
  ['empathy', '我对别人的烦恼不太感兴趣。', true],
  ['order', '我经常忘记把东西放回原处。', true],
  ['sensitivity', '大多数时候，我都觉得放松。', true],
  ['imagination', '我对抽象的概念没什么兴趣。', true],
  ['social', '聚会时，我会和许多不同的人聊天。', false],
  ['empathy', '我能感受到别人的情绪。', false],
  ['order', '我喜欢事情井井有条。', false],
  ['sensitivity', '我很容易心烦。', false],
  ['imagination', '我觉得抽象的想法很难理解。', true],
  ['social', '我喜欢待在不太引人注意的地方。', true],
  ['empathy', '我对了解别人没多少兴趣。', true],
  ['order', '我常把东西弄得乱糟糟的。', true],
  ['sensitivity', '我很少觉得情绪低落。', true],
  ['imagination', '我的想象力不太丰富。', true],
];

export function scoreInventory(answers: readonly number[]): Record<TraitKey, number> | null {
  if (answers.length !== items.length) return null;
  const result = { social: 0, empathy: 0, order: 0, sensitivity: 0, imagination: 0 };
  for (const [i, [trait, , reverse]] of items.entries()) {
    const answer = answers[i];
    if (!Number.isInteger(answer) || answer < 1 || answer > 5) return null;
    result[trait] += reverse ? 6 - answer : answer;
  }
  return result;
}

// Local play suggestions only. These bands are not population norms.
export function playBand(score: number): TraitBand {
  return score < 10 ? 'low' : score > 14 ? 'high' : 'mid';
}

// The order is part of the v1 share format. Append new decks under a new version.
const majorArcana = [
  ['愚人', '把第一次尝试安排得小一点，看看实际走出去会遇到什么。', '出发前检查一件容易漏掉的事，比如时间、预算或返程。'],
  ['魔术师', '看看手边已有的材料，选一样做出可以展示的东西。', '想说服别人之前，自己先试一遍答应要做的事。'],
  ['女祭司', '有件事还没想明白，可以把观察到的细节记下来。', '把亲眼所见和自己的猜测各写一行，看看还缺哪条消息。'],
  ['皇后', '给正在成长的事留些照料的时间，今天就做一件具体的小事。', '看看你最近一直在照顾谁，也给自己的休息留个位置。'],
  ['皇帝', '把分工和期限说清楚，让一起做事的人知道可以依靠什么。', '检查一条沿用很久的规矩，现在还有谁从中受益？'],
  ['教皇', '向做过这件事的人请教，问问他最初是怎样学会的。', '遇到一句大家都这么说的话，找个具体例子核对。'],
  ['恋人', '做选择时，和受影响的人谈谈你们各自最看重什么。', '回想上一次答应对方时，你有没有省略一个重要条件。'],
  ['战车', '选定今天要到达的一处，把容易分心的安排挪开。', '两项安排互相拉扯时，停下来决定哪一项可以改期。'],
  ['力量', '遇到僵局，试着放慢语速，把最难开口的那句话说完整。', '留意你正在勉强撑住的部分，找一件能交给别人帮忙的事。'],
  ['隐士', '留一段安静时间，重读当初记下这个问题时的想法。', '如果独自想了很久，可以找一个信任的人听听不同的看法。'],
  ['命运之轮', '最近什么条件有了变化？重新看看原先搁置的选择。', '给容易变动的安排留个备选，约定什么时候再确认。'],
  ['正义', '把各方答应的事情列出来，按同一套标准逐项核对。', '下判断前，把另一方还没来得及说明的情况问清楚。'],
  ['倒吊人', '暂缓一个急着做的决定，试着从对方的位置描述这件事。', '等下去会多知道什么？给自己约一个重新决定的日期。'],
  ['死神', '找出已经结束的那部分，归还物品、交接工作或认真道别。', '看看有哪些安排只是出于习惯还在继续，可以从一件开始收尾。'],
  ['节制', '把两种做法各试一小部分，观察怎样配合最合适。', '最近哪件事占去了太多精力？替另一件重要的事腾出时间。'],
  ['恶魔', '留意让你明知疲惫还停不下来的诱因，记录它出现的时刻。', '找一个有余地的小环节，试试改变原来习惯性的反应。'],
  ['高塔', '原来的安排突然行不通时，先确认还有哪些条件可靠。', '想想最近反复出现的小问题，有哪一个现在就能修补。'],
  ['星星', '记下一件让你重新有兴致的小事，给它留出下次尝试的机会。', '如果长远目标显得太远，看看今天能恢复哪一种日常习惯。'],
  ['月亮', '事情还看不清时，记下你最想核实的细节，等消息齐了再决定。', '回头看看让你不安的猜测，有哪些已经能用事实澄清。'],
  ['太阳', '把最近确实做成的一件事告诉同伴，也说说谁帮过忙。', '给预期中的好结果补一道检查，确认最后一个环节有人负责。'],
  ['审判', '重新看一次以前的决定，把现在才知道的情况也考虑进去。', '若总在责怪自己，挑一处能实际弥补的地方着手。'],
  ['世界', '为做完的事整理一个收尾，记录下次还想沿用的做法。', '看看哪一处还差最后一步，完成它再开始下一个安排。'],
] as const;

export const tarotVersion = 'tarot-major-v1';
export const deckSize = majorArcana.length;
export type TarotCard = { index: number; reversed: boolean };

export function validCard(value: unknown): value is TarotCard {
  if (!value || typeof value !== 'object') return false;
  const card = value as TarotCard;
  return Number.isInteger(card.index) && card.index >= 0 && card.index < deckSize && typeof card.reversed === 'boolean';
}

export function drawCard(randomBelow: (limit: number) => number): TarotCard {
  const face = randomBelow(deckSize * 2);
  return { index: Math.floor(face / 2), reversed: face % 2 === 1 };
}

export function readCard(card: TarotCard) {
  const [name, upright, reversed] = majorArcana[card.index];
  return { name, position: card.reversed ? '逆位' : '正位', meaning: card.reversed ? reversed : upright };
}

export function cardCode(card: TarotCard) {
  return 'v1-' + card.index + (card.reversed ? 'r' : 'u');
}

export function parseCardCode(value: unknown): TarotCard | null {
  if (typeof value !== 'string') return null;
  const match = /^v1-(0|[1-9][0-9]?)([ur])$/.exec(value);
  if (!match || match[0] !== value || Number(match[1]) >= deckSize) return null;
  return { index: Number(match[1]), reversed: match[2] === 'r' };
}

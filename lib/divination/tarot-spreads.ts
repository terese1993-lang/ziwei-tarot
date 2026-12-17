import { readTable as readPineTable } from '../../shared/core/tarot';
import { pineCardScenes } from './pine-card-scenes';
import { deckSize as majorCount } from './tarot';
import { cardReflection } from './choice-reflection';
import { minorArcana } from './minor-arcana';
import { tarotNotes, type PlaceRole } from './tarot-notes';
import { answerTarotQuestion } from './tarot-question';
import { synthesizeTable } from './tarot-synthesis';
import { minorPositionNotes, readGeneralOutlook } from './tarot-outlook';

export * from './tarot-deck';
import {getSpread,readSpreadCard,type SpreadId,type Table,type TableReading,type TableRow} from './tarot-deck';
const themes = [
  ['轻装试水','脚下没看清'],['手边够用、直接动手','摊子铺得太散'],['留心台面下的细节','还没核实就先猜'],
  ['慢慢养出分量','顾着别人耗空自己'],['先把边界立住','管太死或没人拍板'],['顺着成熟门道走','旧规矩有点卡手'],
  ['把看重的事对齐','条件没说透先应下'],['锁准目标往前推','两头拉扯原地晃'],['手稳慢磨','累到见底还在硬撑'],
  ['躲开热闹自己捋','关起门来钻死胡同'],['顺着风向换挡','计划被变数打乱'],['按同一把尺子核对','只听了一面之词'],
  ['先停一拍换角度','被动干等攒委屈'],['痛快给旧事收口','明知该停舍不得放'],['调出舒服的配比','节奏太满或撞车'],
  ['认清牵住你的东西','趁清醒松开旧习惯'],['旧前提已经松动','裂缝贴胶带硬撑'],['气顺之后慢慢蓄力','期待太远反泄气'],
  ['雾厚时先查证','疑点正在露底'],['敞亮推进、亮实绩','急着报喜漏收尾'],['复盘之后换新档','光顾自责不翻篇'],['收好尾再启新章','临门一脚差收口']
] as const;

const slotRoles: Record<SpreadId, readonly PlaceRole[]> = {
  one: ['daily'],
  path: ['present', 'obstacle', 'advice'],
  choice: ['origin', 'gain', 'cost', 'gain', 'cost'],
};

// In a spread, each suit brings a different practical question to the same position.
const suitLenses = [
  {origin:'你最想亲手试一次的是什么？',cost:'这件事开始以后，还要由谁持续出力？'},
  {origin:'这次选择牵动了你对谁的感情？',cost:'有哪份期待可能需要放下？'},
  {origin:'你希望先弄清哪一个疑问？',cost:'如果把分歧摆上桌，你要准备好听到哪种意见？'},
  {origin:'你最希望安顿好哪一部分生活？',cost:'这份选择要从眼下的时间或预算里挪走多少？'},
] as const;

export function readTable(table:Table, question?:string, silent = false): TableReading {
  if (process.env.NEXT_PUBLIC_PINE_DECK === '1' && !question?.trim()) return readPineTable(table);
  const spread=getSpread(table.spread);
  const roles=slotRoles[table.spread];
  const rows: TableRow[]=table.cards.map((card,i)=>{
    const base=readSpreadCard(card), slot=spread.slots[i];
    const role=roles[i];
    if (process.env.NEXT_PUBLIC_TOY_BUILD === '1' || silent) {
      const {theme, question} = cardReflection(card, i, table.spread);
      const symbol = process.env.NEXT_PUBLIC_PINE_DECK === '1' ? pineCardScenes[card.index] : card.index < majorCount ? tarotNotes[card.index].symbol : minorArcana[card.index-majorCount].symbol;
      return {...base, ...card, slot:slot.name, prompt:slot.prompt, symbol, theme,
        meaning:base.position+'可以从「'+theme+'」这个角度读。', inPlace:question, action:question};
    }
    if(card.index>=majorCount){
      const minor=minorArcana[card.index-majorCount];
      const notes=minorPositionNotes(card.index,card.reversed);
      const action=notes.action+'。';
      const lens=suitLenses[Math.floor((card.index-majorCount)/14)];
      const angles={advice:action,daily:notes.check+'？',obstacle:notes.obstacle+'。',present:notes.present+'。',gain:notes.sign+'。',origin:lens.origin,cost:lens.cost};
      const inPlace=angles[role];
      return {...base,...card,slot:slot.name,prompt:slot.prompt,symbol:minor.symbol,inPlace,action,theme:minor.name};
    }
    const note=tarotNotes[card.index];
    const inPlace=card.reversed ? note.places.rev[role] : note.places.up[role];
    return {...base,...card,slot:slot.name,prompt:slot.prompt,symbol:note.symbol,
      meaning:card.reversed?note.reversed:note.upright, inPlace,
      action:base.meaning, theme:themes[card.index][Number(card.reversed)]};
  });
  const synthesis = synthesizeTable(table.spread, rows, silent);
  if (process.env.NEXT_PUBLIC_TOY_BUILD !== '1' && !silent && question?.trim()) {
    const outlook = readGeneralOutlook(question,table.spread,rows);
    const answer = outlook ?? answerTarotQuestion(table.spread, table.cards, question);
    return {spread,rows,synthesis,answer};
  }
  return {spread,rows,synthesis,answer:''};
}
export function tableText(table:Table, question?:string) {
  const {spread,rows,synthesis,answer}=readTable(table, question);
  return [
    spread.name,
    ...rows.map(r=>[r.slot+' · '+r.name+' · '+r.position,r.symbol,r.meaning,r.inPlace].join('\n')),
    synthesis,
    ...(answer ? ['结合所问\n' + answer] : []),
  ].join('\n\n');
}

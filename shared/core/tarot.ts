import {getSpread,readSpreadCard,type Table,type TableReading} from '../../lib/divination/tarot-deck';
import {cardReflection} from '../../lib/divination/choice-reflection';
import {pineCardScenes} from '../../lib/divination/pine-card-scenes';
export * from '../../lib/divination/tarot-deck';
export function readTable(table:Table):TableReading{
  const spread=getSpread(table.spread);
  const rows=table.cards.map((card,i)=>{
    const face=readSpreadCard(card),slot=spread.slots[i];
    const {theme,question}=cardReflection(card,i,table.spread);
    return {...card,...face,slot:slot.name,prompt:slot.prompt,symbol:pineCardScenes[card.index],theme,
      meaning:face.position+'可以从「'+theme+'」这个角度读。',inPlace:question,action:question};
  });
  const [first,second,third,fourth,fifth]=rows;
  let synthesis='今天这张牌的关键词是「'+first.theme+'」。不妨带着这个念头过这一天，看看生活里哪一处悄悄和它呼应上了。';
  if(table.spread==='path')synthesis='眼下的「'+first.theme+'」已经透出不少线索。遇到「'+second.theme+'」时，可以试着从「'+third.theme+'」里挑一件小事做。';
  if(table.spread==='choice')synthesis=['最初的心意：'+first.inPlace,'往 A 边走：把「'+second.theme+'」的收获与「'+third.theme+'」的考量放在一起看，哪一点最打动此刻的你？','往 B 边走：带着「'+fourth.theme+'」和「'+fifth.theme+'」的画面，心里更靠近哪一边？'].join('\n\n');
  return {spread,rows,synthesis,answer:''};
}

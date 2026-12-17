import {deckSize as majorCount, parseCardCode, readCard, type TarotCard} from './tarot';
import {minorArcana} from './minor-arcana';
type Lens = 'focus' | 'friction' | 'advice';
export type Slot = { name: string; prompt: string; lens: Lens };
export const spreads = [
  {id:'one', name:'今日一牌', intro:'今天值得留神的一件事', slots:[
    {name:'今日提示', prompt:'今天可以把力气放在哪儿？', lens:'advice'}]},
  {id:'path', name:'处境与行动', intro:'看眼前的情况、遇到的困难和下一步能做的事', slots:[
    {name:'现状',prompt:'事情现在走到哪一步了？',lens:'focus'},
    {name:'阻碍',prompt:'眼下是什么拖住了进度？',lens:'friction'},
    {name:'行动',prompt:'接下来从哪儿下手最合适？',lens:'advice'}]},
  {id:'choice', name:'二选一', intro:'比较两个选择各有什么好处，要付出什么', slots:[
    {name:'出发点',prompt:'做这个决定时，你最看重什么？',lens:'focus'},
    {name:'A 的收获',prompt:'你希望 A 带来什么？',lens:'focus'},
    {name:'A 的代价',prompt:'选 A 需要付出什么？',lens:'friction'},
    {name:'B 的收获',prompt:'你希望 B 带来什么？',lens:'focus'},
    {name:'B 的代价',prompt:'选 B 需要付出什么？',lens:'friction'}]}
] as const;
export type SpreadId = typeof spreads[number]['id'];
export type Table = { spread: SpreadId; cards: TarotCard[] };
export type TableRow = TarotCard & {
  name: string;
  position: string;
  slot: string;
  prompt: string;
  symbol: string;
  meaning: string;
  inPlace: string;
  action: string;
  theme: string;
};
export type TableReading = {
  spread: typeof spreads[number];
  rows: TableRow[];
  synthesis: string;
  answer: string;
};
export const spreadVersion = 'tarot-spread-v3';
export const fullDeckSize = majorCount + minorArcana.length;
export function readSpreadCard(card:TarotCard) {
  if(card.index<majorCount)return readCard(card);
  const minor=minorArcana[card.index-majorCount];
  return { name:minor.name, position:card.reversed?'逆位':'正位', meaning:card.reversed?minor.reversed:minor.upright };
}
export function getSpread(id: SpreadId) { return spreads.find(s=>s.id===id)!; }
export function validTable(value: unknown): value is Table {
  if (!value || typeof value !== 'object') return false;
  const table = value as Table;
  const spread = spreads.find(s=>s.id===table.spread);
  return !!spread && Array.isArray(table.cards) && table.cards.length===spread.slots.length &&
    table.cards.every(c=>c && Number.isInteger(c.index) && c.index>=0 && c.index<fullDeckSize && typeof c.reversed==='boolean') &&
    new Set(table.cards.map(c=>c.index)).size===table.cards.length;
}
export function shuffledDeck(randomBelow: (n:number)=>number) {
  const deck = Array.from({length:fullDeckSize}, (_,index)=>({index,reversed:!!randomBelow(2)}));
  for (let i=deck.length-1;i>0;i--) {
    const j=randomBelow(i+1);
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
export function tableCode(table:Table) {
  return [table.cards.some(c=>c.index>=majorCount)?'v3':'v2',table.spread,...table.cards.map(c=>String(c.index)+(c.reversed?'r':'u'))].join('.');
}
export function parseTable(code:unknown):Table|null {
  const old=parseCardCode(code);
  if(old)return {spread:'one',cards:[old]};
  if(typeof code!=='string'||code.length>45)return null;
  const [version,spread,...parts]=code.split('.');
  if(version!=='v2'&&version!=='v3')return null;
  if(parts.some(p=>!/^(?:0|[1-9]\d?)[ur]$/.test(p)||p.trim()!==p))return null;
  const table={spread,cards:parts.map(p=>({index:Number(p.slice(0,-1)),reversed:p.endsWith('r')}))};
  if(version==='v2'&&table.cards.some(c=>c.index>=majorCount))return null;
  return validTable(table)?table:null;
}

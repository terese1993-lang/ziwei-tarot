import {getSpread, readSpreadCard, tableCode, validTable, type Table} from './tarot-spreads';

type ToyBridge = {
  isSupport: (ability: string) => Promise<boolean>;
  share: (options: {path: string}) => Promise<unknown>;
};

export async function shareToyTarot(table: Table): Promise<string> {
  if (!validTable(table)) throw new Error('Invalid tarot spread');
  const sdk = (window as Window & {toy?: ToyBridge}).toy;
  if (sdk && await sdk.isSupport('share').catch(() => false)) {
    await sdk.share({path: 'index.html?card=' + tableCode(table)});
    return '';
  }
  const spread = getSpread(table.spread);
  const text = [spread.name, ...table.cards.map((card, i) => {
    const face = readSpreadCard(card);
    return [spread.slots[i].name, face.name, face.position].join(' · ');
  })].join('\n');
  if (navigator.share) {
    await navigator.share({text});
    return '';
  }
  await navigator.clipboard.writeText(text);
  return '已复制本次塔罗牌面。';
}

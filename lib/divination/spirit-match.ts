import { spiritCards } from './spirit-copy';
import { traits } from './mini-ipip';
import type { TraitKey } from './mini-ipip-copy';

// A game pairing, independent of the drawn spread. Deck order breaks exact ties.
export function matchSpirit(scores: Record<TraitKey, number>) {
  let nearest = 0;
  let shortest = Infinity;
  for (const [index, card] of spiritCards.entries()) {
    const distance = traits.reduce((sum, trait, i) => sum + (scores[trait] - card.profile[i]) ** 2, 0);
    if (distance < shortest) {
      nearest = index;
      shortest = distance;
    }
  }
  return nearest;
}

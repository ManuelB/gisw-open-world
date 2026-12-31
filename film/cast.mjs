/** The players in the film. See src/avatar/looks.ts for the numbers. */
const base = { eyes: 0, extra: 0, shoes: 0, bag: 0 };
export const CAST = {
  a: { ...base, skin: 2, hair: 3, hairColor: 2, top: 8, topColor: 5, low: 0, lowColor: 0, bag: 5, extra: 3, eyes: 2 },
  b: { ...base, skin: 5, hair: 9, hairColor: 0, top: 2, topColor: 1, low: 1, lowColor: 1, bag: 1, extra: 1, shoes: 1 },
  c: { ...base, skin: 0, hair: 1, hairColor: 7, top: 3, topColor: 2, low: 2, lowColor: 3, bag: 2, eyes: 3, shoes: 3 },
  d: { ...base, skin: 3, hair: 12, hairColor: 2, top: 5, topColor: 7, low: 3, lowColor: 1, bag: 3, shoes: 4 },
};

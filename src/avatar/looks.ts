/** Everything players can choose. One whole number holds all of it, because that is what travels over the network. */
export const SKINS = ['#ffcfae', '#f4b88c', '#dd9a68', '#bd7a49', '#965a33', '#6d3f24', '#4a2a19'];
/** `hair-<name>` in pupils.glb */
export const HAIRS = ['short', 'tousled', 'buzz', 'curls', 'afro', 'locs', 'bob', 'long', 'ponytail', 'braids', 'bun', 'puffs', 'scarf'] as const;
export const HAIR_COLORS = ['#0f0c0b', '#2c1a13', '#573522', '#7d4a28', '#a8763f', '#d9ae62', '#efd59a', '#b4511f', '#7c2a1d', '#2c7f8c'];
/** A headscarf has nicer colours than hair. */
export const SCARF_COLORS = ['#23303f', '#7b2d43', '#2f6f73', '#c9a27a', '#8d9aa5', '#e4c7a0', '#efe6d6', '#c4622f', '#6d4a86', '#3f78b5'];
export const EYES = ['#5a3218', '#8a6a2c', '#3f7d4e', '#3b78b4'];

export type Print = 'star' | 'seven' | 'bolt' | 'heart';
/** Stripes, see `patterns` in atlas.ts */
export type Pattern = 'plain' | 'stripes' | 'sport' | 'band' | 'sleeves' | 'knit';
export interface Top { model: 'tee' | 'long' | 'hoodie' | 'jacket'; pattern: Pattern; print?: Print }
export const TOPS: Top[] = [
  { model: 'tee', pattern: 'sport', print: 'seven' }, { model: 'tee', pattern: 'plain' }, { model: 'tee', pattern: 'plain', print: 'star' }, { model: 'long', pattern: 'stripes' }, { model: 'long', pattern: 'sleeves', print: 'bolt' },
  { model: 'long', pattern: 'knit' }, { model: 'hoodie', pattern: 'plain' }, { model: 'hoodie', pattern: 'band' }, { model: 'hoodie', pattern: 'plain', print: 'heart' }, { model: 'jacket', pattern: 'sleeves' },
];
export const TOP_COLORS = ['#d3252b', '#f4b41f', '#2266b8', '#1f3458', '#2e8b57', '#1f9aa0', '#7c4fa8', '#e8709a', '#ec7a2c', '#f3eee2'];
export const LOWS = ['jeans', 'joggers', 'shorts', 'skirt'] as const;
export const LOW_COLORS = ['#3d639b', '#24334f', '#2b2d33', '#b99a6b', '#66704a', '#7f8a93', '#7d2f3f', '#cf5f45'];
export const SHOE_COLORS = ['#f4f2ec', '#d5342f', '#2c6fc0', '#2f9160', '#f2bb2e', '#33363d'];
/** Bag and its pocket */
export const BAGS: [string, string][] = [['#2561ad', '#f4b72c'], ['#cf3a34', '#2b3f63'], ['#2f8a63', '#e9e0c4'], ['#6f4a9c', '#ef8fb4'], ['#2c3440', '#e8642c'], ['#e9a62a', '#2a6f8e']];
export const EXTRAS = ['none', 'round', 'square', 'freckles', 'plaster'] as const;

/** What the picker calls them, German and English in the order of the lists above */
export const NAMES = {
  hair: ['Kurz|Short', 'Wuschelig|Tousled', 'Ganz kurz|Very short', 'Locken|Curls', 'Afro|Afro', 'Locs|Locs', 'Bob|Bob', 'Lang|Long', 'Zopf|Ponytail', 'Zwei Zöpfe|Two braids', 'Dutt|Bun', 'Zwei Dutts|Two puffs', 'Kopftuch|Headscarf'],
  hairColor: ['Schwarz|Black', 'Dunkelbraun|Dark brown', 'Braun|Brown', 'Kastanie|Chestnut', 'Hellbraun|Light brown', 'Blond|Blond', 'Hellblond|Light blond', 'Rot|Red', 'Dunkelrot|Dark red', 'Türkis|Teal'],
  scarfColor: ['Nachtblau|Midnight blue', 'Weinrot|Burgundy', 'Petrol|Teal', 'Karamell|Caramel', 'Grau|Grey', 'Sand|Sand', 'Creme|Cream', 'Rost|Rust', 'Lila|Purple', 'Blau|Blue'],
  top: ['Sport\u00adtrikot|Sports shirt', 'T-Shirt|T-shirt', 'T-Shirt mit Stern|Star T-shirt', 'Ringel\u00adshirt|Striped shirt', 'Shirt mit Blitz|Lightning shirt', 'Pullover|Jumper', 'Kapuzen\u00adpulli|Hoodie', 'Pulli mit Streifen|Striped hoodie', 'Pulli mit Herz|Heart hoodie', 'Jacke|Jacket'],
  topColor: ['Rot|Red', 'Gelb|Yellow', 'Blau|Blue', 'Dunkelblau|Navy', 'Grün|Green', 'Türkis|Teal', 'Lila|Purple', 'Rosa|Pink', 'Orange|Orange', 'Creme|Cream'],
  low: ['Jeans|Jeans', 'Jogging\u00adhose|Joggers', 'Kurze Hose|Shorts', 'Rock|Skirt'],
  lowColor: ['Jeansblau|Denim blue', 'Dunkelblau|Navy', 'Schwarz|Black', 'Beige|Beige', 'Olivgrün|Olive', 'Grau|Grey', 'Weinrot|Burgundy', 'Koralle|Coral'],
  shoes: ['Weiß|White', 'Rot|Red', 'Blau|Blue', 'Grün|Green', 'Gelb|Yellow', 'Schwarz|Black'],
  bag: ['Blau|Blue', 'Rot|Red', 'Grün|Green', 'Lila|Purple', 'Schwarz|Black', 'Gelb|Yellow'],
  extra: ['Ohne Extra|No extra', 'Runde Brille|Round glasses', 'Eckige Brille|Square glasses', 'Sommer\u00adsprossen|Freckles', 'Pflaster|Plaster'],
  eyes: ['Braun|Brown', 'Haselnuss|Hazel', 'Grün|Green', 'Blau|Blue'],
} as const;

export interface Look { skin: number; hair: number; hairColor: number; top: number; topColor: number; low: number; lowColor: number; shoes: number; extra: number; bag: number; eyes: number }
/** Sizes of the lists. Their product is LOOK_COUNT in limits.ts. */
export const SIZES: Look = {
  skin: SKINS.length, hair: HAIRS.length, hairColor: HAIR_COLORS.length, top: TOPS.length, topColor: TOP_COLORS.length, low: LOWS.length, lowColor: LOW_COLORS.length,
  shoes: SHOE_COLORS.length, extra: EXTRAS.length, bag: BAGS.length, eyes: EYES.length,
};
const KEYS = Object.keys(SIZES) as (keyof Look)[];
export const LOOKS = KEYS.reduce((n, key) => n * SIZES[key], 1);

export function unpack(look: number): Look {
  const out = { ...SIZES };
  let rest = Number.isSafeInteger(look) && look >= 0 ? look % LOOKS : 0;
  for (const key of KEYS) { out[key] = rest % SIZES[key]; rest = Math.floor(rest / SIZES[key]); }
  return out;
}
export function pack(look: Look): number {
  let n = 0;
  for (const key of [...KEYS].reverse()) n = n * SIZES[key] + (((look[key] % SIZES[key]) + SIZES[key]) % SIZES[key]);
  return n;
}
/** Any mixture, but more often than not something people really wear. */
export function randomLook(random: () => number = Math.random): number {
  const any = (n: number) => Math.floor(random() * n), look = Object.fromEntries(KEYS.map((key) => [key, any(SIZES[key])])) as unknown as Look;
  if (look.hairColor === SIZES.hairColor - 1 && random() < 0.8) look.hairColor = any(4); // dyed hair is rare
  if (look.skin > 3 && look.hairColor > 3 && random() < 0.85) look.hairColor = any(3);
  if (look.extra && random() < 0.4) look.extra = 0;
  return pack(look);
}

// Checks every learning video of src/learn/videos.json at YouTube, politely one after the other: does it still exist, may it be embedded,
// is it marked as safe for families, can it be played in the USA and in Germany, and are title, channel and length still the same?
// node scripts/videos.mjs            prints what is wrong (exit code 1 if a video has to be replaced)
// node scripts/videos.mjs --write    also writes the facts and today's date into the list
// node scripts/videos.mjs --show     also prints the descriptions, for somebody who chooses new videos
// Further words are video ids: only these are checked. No key, no login, nothing is downloaded but the public page of each video.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../src/learn/videos.json', import.meta.url), HEAD = { 'user-agent': 'Mozilla/5.0 (compatible; school-link-check)', cookie: 'SOCS=CAI' };
const words = process.argv.slice(2), write = words.includes('--write'), show = words.includes('--show'), only = words.filter((w) => !w.startsWith('--'));
const list = JSON.parse(readFileSync(FILE, 'utf8')), today = new Date().toISOString().slice(0, 10), pause = (ms) => new Promise((done) => setTimeout(done, ms));
// Channels do not always tell YouTube that somebody paid. The words around a sponsor's name are printed, a person has to look.
const SPONSOR = /.{0,60}(?:sponsor|brought to you by|in partnership with|thanks to .{3,60} for (?:support|partner|help)|supported by|paid promotion|promo code|gesponsert|werbung|anzeige\b|in kooperation mit|unterstützt von).{0,90}/gi;
let bad = 0, changed = 0, blocked = false;

async function get(url) {
  const r = await fetch(url, { headers: HEAD, signal: AbortSignal.timeout(20_000) });
  if (r.status === 429 || /\/sorry\/|consent\./.test(r.url)) { blocked = true; throw new Error(`YouTube asks us to stop (${r.status}). Please try again tomorrow.`); }
  return r;
}

async function check(id, video) {
  const faults = [], embed = await get(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`);
  if (!embed.ok) return { faults: [`not there or not to be embedded (${embed.status})`] };
  const html = await (await get(`https://www.youtube.com/watch?v=${id}&hl=${video.lang}&gl=US`)).text(), data = JSON.parse(/ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var\s|<\/script>)/s.exec(html)?.[1] ?? '{}');
  const status = data.playabilityStatus ?? {}, details = data.videoDetails, about = data.microformat?.playerMicroformatRenderer, countries = about?.availableCountries;
  if (!details || !about) { if (/bot/i.test(status.reason ?? '')) { blocked = true; throw new Error('YouTube wants to see a person. Please try again tomorrow.'); } return { faults: [`page without facts (${status.status ?? '?'} ${status.reason ?? ''})`] }; }
  if (!status.playableInEmbed) faults.push('may not be embedded');
  if (!about.isFamilySafe) faults.push('not marked as safe for families');
  if (countries && !countries.includes('US')) faults.push('blocked in the USA');
  if (data.paidContentOverlay) faults.push('a company has paid for something in it');
  if (details.isLiveContent && details.isLive) faults.push('a live stream');
  const tracks = data.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  const facts = { lang: video.lang, title: details.title, channel: details.author, seconds: +details.lengthSeconds, captions: ['de', 'en'].filter((l) => tracks.some((t) => t.languageCode.startsWith(l) && t.kind !== 'asr')) };
  if (countries && !countries.includes('DE')) facts.notIn = ['DE'];
  if (data.adPlacements?.length) facts.ads = true; // YouTube may show advertisements with it
  return { faults, facts, text: details.shortDescription };
}

for (const id of only.length ? only : Object.keys(list)) {
  const video = list[id] ?? { lang: 'en' };
  try {
    const { faults, facts, text } = await check(id, video), news = facts && video.title ? ['title', 'channel', 'seconds'].filter((k) => facts[k] !== video[k]).map((k) => `${k}: ${video[k]} → ${facts[k]}`) : [];
    if (faults.length) bad++;
    if (news.length) changed++;
    console.log(`${faults.length ? 'BAD ' : news.length ? 'news' : 'ok  '} ${id} ${facts ? `${Math.floor(facts.seconds / 60)}:${String(facts.seconds % 60).padStart(2, '0')} ${facts.channel} | ${facts.title}${facts.notIn ? ' | NOT IN GERMANY' : ''}${facts.ads ? ' | ads' : ''} | cc ${facts.captions}` : video.title ?? ''}${[...faults, ...news].map((f) => `\n       ${f}`).join('')}`);
    for (const [words] of (text ?? '').replace(/\s+/g, ' ').matchAll(SPONSOR)) console.log(`       look: ${words}`);
    if (show && text) console.log(`       ${text.replace(/\s+/g, ' ').slice(0, 420)}`);
    if (write && facts && !faults.length && list[id]) list[id] = { ...facts, checked: today };
  } catch (e) { console.log(`??   ${id} ${e.message}`); if (blocked) break; }
  await pause(1200);
}
if (write) writeFileSync(FILE, `{\n${Object.entries(list).map(([id, v]) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`${bad} to be replaced, ${changed} changed${blocked ? ', not finished' : ''}`);
process.exit(bad || blocked ? 1 : 0);

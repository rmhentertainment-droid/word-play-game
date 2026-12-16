// Writes a game's song.json from the Wix "Songs" collection, so the song title and audio link
// are never typed by hand. Run from the tots-mots-app folder:
//   node games/tools/pull-song.mjs                 (Clean Up Crew)
//   node games/tools/pull-song.mjs scrub-squad     (Scrub Squad)
//   node games/tools/pull-song.mjs coin-crew-market (Coin Crew Market: three songs, written to songs.json)
//   node games/tools/pull-song.mjs match-it         (Match It!: one song per face, written to songs.json)
//   node games/tools/pull-song.mjs put-it-together  (Put It Together mockup: song + remix, to mockups/put-it-together)
//   node games/tools/pull-song.mjs --find germ     (list songs whose title contains a word, with their songKey)
// The songKeys below must match the Songs collection exactly (they are looked up, not changed).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createClient, OAuthStrategy, media } from '@wix/sdk';
import { items } from '@wix/data';

const GAMES = {
  'clean-up-crew': 'clean-up-crew-we-got-this',
  'scrub-squad': 'no-germs',
};
// Games that play more than one song: { id used by the game: songKey }, written to <game>/songs.json
const MULTI = {
  'coin-crew-market': { p1: 'countin-with-the-crew-pt-1', p2: 'countin-with-the-crew-pt-2', p3: 'countin-with-the-crew-pt-3' },
  // Match It!: one song per face, keyed by the face id in match-it/faces.json. Add a face's song here when its face is added.
  'match-it': { 'same-same-different': 'same-same-different' },
  // All Through The Town: the two released takes. Parts 4-6 are unreleased and have no Songs record (see its songs.json).
  'all-through-the-town': { p2: 'wheels-on-the-bus', p3: 'wheels-on-the-bus-souled-out-remix' },
  // Put It Together (picture puzzle, mockup stage): the song and its remix
  'put-it-together': { main: 'put-it-together', remix: 'put-it-together-remix' },
  // What Color Is It? Balloon Pop: add { main: '<songKey>', remix: '<songKey>' } here once both songs are in the Songs collection (not yet, Dec 15)
};
// Games still at mockup stage keep their songs.json next to the mockup, not in games/ (which is published)
const OUT_DIR = { 'put-it-together': 'mockups/put-it-together' };

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1).trim()];
  }),
);
const client = createClient({ modules: { items }, auth: OAuthStrategy({ clientId: env.EXPO_PUBLIC_WIX_CLIENT_ID }) });
const COLLECTION = env.EXPO_PUBLIC_SONGS_COLLECTION_ID || 'Songs';

if (process.argv[2] === '--find') {
  const word = (process.argv[3] || '').toLowerCase();
  let res = await client.items.query(COLLECTION).limit(100).find();
  const all = [...res.items];
  while (res.hasNext()) { res = await res.next(); all.push(...res.items); }
  for (const s of all.filter((x) => String(x.title || '').toLowerCase().includes(word))) {
    console.log(`${s.songKey}\t${s.title}\t${s.album || ''}\t${s.duration ?? '?'}s`);
  }
  process.exit(0);
}

const game = process.argv[2] || 'clean-up-crew';
const record = (s) => ({ songId: s._id, songKey: s.songKey, title: s.title, album: s.album,
  audio: typeof s.audioUrl === 'string' && s.audioUrl.startsWith('wix:audio://') ? media.getAudioUrl(s.audioUrl).url : s.audioUrl,
  duration: s.duration ?? null, source: 'Wix Songs collection' });
if (MULTI[game]) {
  const OUT_M = `${OUT_DIR[game] || `games/${game}`}/songs.json`;
  const old = existsSync(OUT_M) ? JSON.parse(readFileSync(OUT_M, 'utf8')) : { songs: {} };
  old.songs = old.songs || {};
  for (const [id, key] of Object.entries(MULTI[game])) {
    const r = await client.items.query(COLLECTION).eq('songKey', key).limit(1).find();
    if (!r.items[0]) { console.error(`No song with songKey = "${key}". Try --find to look it up.`); process.exit(1); }
    // keep the game's own fields (beat grid, loop points, audioLight) next to the record
    old.songs[id] = { ...(old.songs[id] || {}), ...record(r.items[0]) };
    console.log(`${id}: ${old.songs[id].title} (${old.songs[id].duration}s)`);
  }
  writeFileSync(OUT_M, JSON.stringify(old, null, 2) + '\n');
  console.log(`Wrote ${OUT_M}`);
  process.exit(0);
}
const SONG_KEY = GAMES[game];
if (!SONG_KEY) { console.error(`Unknown game "${game}". Known: ${[...Object.keys(GAMES), ...Object.keys(MULTI)].join(', ')}`); process.exit(1); }
const OUT = `games/${game}/song.json`;

const res = await client.items.query(COLLECTION).eq('songKey', SONG_KEY).limit(1).find();
const s = res.items[0];
if (!s) { console.error(`No song with songKey = "${SONG_KEY}". Try --find to look it up.`); process.exit(1); }
const audio = typeof s.audioUrl === 'string' && s.audioUrl.startsWith('wix:audio://') ? media.getAudioUrl(s.audioUrl).url : s.audioUrl;
const song = { songId: s._id, songKey: s.songKey, title: s.title, album: s.album, audio, duration: s.duration ?? null, source: 'Wix Songs collection' };
// keep anything else a game stores next to the record (e.g. Scrub Squad's section markers)
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
writeFileSync(OUT, JSON.stringify({ ...old, ...song }, null, 2) + '\n');
console.log(`Wrote ${OUT}: ${song.title} (${song.duration}s)`);

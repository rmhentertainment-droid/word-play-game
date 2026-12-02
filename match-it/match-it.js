// <match-it> — Match It!, the matching game template for totsmots.com (Kids mode > Games). Ages 3–8, PreK–2nd grade.
// One engine, many faces: each song is a face (its own art, voice clips and content bank) on the same pair-matching
// mechanic. The mechanic is the lesson: no clock, no counter, no score, no fail state. A memory miss just flips back;
// an open-face miss wiggles and keeps the first pick. The song plays only from "Play the song" and on the win screen.
//
// Rungs (faces.json "rungs"): Littles 3–4 (4 pairs, open-face tap-match) · PreK–K 4–6 (6 pairs, memory)
//                             1st–2nd 6–8 (all 8, memory). Littles and PreK–K deal a random draw each game.
// Faces (faces.json "faces"): Same Same Different (The Word Play) · What Color Is It? (Littles, off until its album
// art, card back and song arrive). A face shows only when enabled and its key art, card back and song are all there.
// Adding a face is data only: an entry in faces.json, its files, and its song in songs.json. A face that needs anything
// beyond pair-matching is a new template, not a face.
//
// Files next to this script:
//   faces.json   the content model (rungs, timing, faces: bank, words, images, colours + shapes, voice, rounds)
//   songs.json   each face's song record from the Wix Songs collection (tools/pull-song.mjs match-it; never type a
//                title by hand). Songs stream from their Wix links; no song files are kept in this public repo.
//   art/         Arthur's art per face (card objects trimmed to squares, card-back mark, album cover, title banner)
//   voice/       Miss Tot's clips (ElevenLabs): one per bank item per face, plus shared/you-found-them-all.mp3. No TTS.
//   fonts/       Lato 700/900 (OFL). Titles use Luckiest Guy from Google Fonts.
// Attributes:
//   exit-label            set when drawn inside Kids mode: a back button on the picker (fires game-exit)
//   data-url              folder holding the files above (defaults to the folder this script came from)
//   show-disabled-faces   test pages only: also lists faces that are off, with placeholders for missing slots
// Events: game-audio {playing}, game-exit, game-finish {face, rung, round, pairs}. The song announces itself with window
// event "tm-media-play" {el: its own audio element} so the site music player fades out (never el: null, which fades the game too); other audio on the page is paused while game audio plays.
// No ads, purchases, outbound links or data collection. Saved on the device only (localStorage "matchit-v1"): the
// last song, level and round picked.
(() => {
const SCRIPT_URL = (typeof document !== 'undefined' && (document.currentScript?.src ||
  [...document.querySelectorAll('script[src]')].map((s) => s.src).find((u) => /match-it\.js(\?|$)/.test(u)))) || '';
const SAVE_KEY = 'matchit-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  play: svg('<path d="M7 5l12 7-12 7z"/>'),
  pause: svg('<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>'),
  note: svg('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  shuffle: svg('<path d="M3 7h3c4 0 6 10 10 10h4"/><path d="M3 17h3c1.6 0 2.8-1.5 3.9-3.4M13.9 9.4C15 7.6 16.3 7 18 7h2"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  speaker: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 010 6"/><path d="M18.5 6.5a8 8 0 010 11"/>'),
};

const CSS = `
:host{display:block;min-height:100%;background:#f3ede2;color:#1d1a17;font:16px/1.5 Lato,system-ui,sans-serif;
  --paper:#fffdf7;--ink:#1d1a17;--soft:#6d6459;--line:#e6dccb;
  --red:#e5352b;--orange:#f7941d;--yellow:#ffcc29;--green:#26a548;--blue:#1e7fd8;--purple:#8e44ad;--tan:#c99358;--tan2:#a8733c}
*{box-sizing:border-box;min-width:0}
[hidden]{display:none!important}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
img{user-select:none;-webkit-user-drag:none}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.app{max-width:760px;margin:0 auto;min-height:100vh;min-height:100dvh;background-color:var(--paper);position:relative;container-type:inline-size;
  background-image:radial-gradient(circle at 1px 1px,#efe6d6 1px,transparent 1.2px);background-size:22px 22px;overflow-x:clip}
.screen{padding:16px max(4vw,14px) 28px}
.disp{font-family:"Luckiest Guy","Arial Black",Impact,sans-serif;font-weight:400;letter-spacing:.02em;line-height:1.05}
.top{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.top h1{font-size:clamp(26px,6vw,36px);margin:0;flex:1}
.iconbtn{width:44px;height:44px;border-radius:50%;border:2px solid var(--ink);background:#fff;display:grid;place-items:center;flex:none;padding:0}
.iconbtn svg,.pill svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px 18px;border-radius:999px;border:2px solid var(--ink);background:#fff;font-weight:900;line-height:1.15}
.pill.go{background:var(--blue);color:#fff;border-color:#155ea3}
.pill.playing{background:var(--yellow)}
.note{font-size:14px;color:var(--soft)}
.ph{border:2px dashed #b9ad9a;background:repeating-linear-gradient(45deg,#f4efe6 0 10px,#ece5d8 10px 20px);color:var(--soft);
  display:grid;place-items:center;text-align:center;font-size:13px;font-weight:700;padding:10px;border-radius:12px}

/* ---------- picker ---------- */
.banner{display:block;width:min(100%,460px);height:auto;margin:0 auto 6px;mix-blend-mode:multiply;border-radius:6px}
.step{font-weight:900;font-size:18px;margin:6px 0 8px}
.faces{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:6px 0 18px}
.face{border:3px solid var(--line);border-radius:14px;background:#fff;padding:10px;text-align:left;display:flex;flex-direction:column;gap:6px}
.face[aria-pressed=true]{border-color:var(--blue);box-shadow:0 0 0 3px #1e7fd833}
.face .art{aspect-ratio:1;border-radius:10px;overflow:hidden;display:block}
.face .art img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.face b{font-size:16px;line-height:1.2}
.face small{color:var(--soft);font-size:14px}
.face em{font-style:normal;font-size:12px;font-weight:900;color:#fff;background:var(--red);border-radius:6px;padding:1px 6px;align-self:flex-start}
.rungs{display:grid;gap:10px}
.rung{display:flex;align-items:center;gap:12px;border:3px solid var(--line);border-radius:14px;background:#fff;padding:10px 14px;text-align:left;min-height:64px}
.rung[aria-pressed=true]{border-color:var(--green);box-shadow:0 0 0 3px #26a54833}
.rung .dot{width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;color:#fff;font-weight:900}
.rung b{display:block}
.rung .sub{font-size:14px;color:var(--soft)}
.rounds{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.chip{min-height:44px;padding:6px 16px;border-radius:999px;border:2px solid var(--line);background:#fff;font-weight:700}
.chip[aria-pressed=true]{border-color:var(--ink);background:var(--yellow)}
.startrow{margin-top:18px;display:flex;justify-content:flex-end}
.startrow .pill{font-size:18px;padding:10px 24px}

/* ---------- board ---------- */
.boardhead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.boardhead .t{flex:1;min-width:150px}
.boardhead .t b{display:block;font-size:22px;line-height:1.15;font-weight:400}
.boardhead .t span{font-size:13px;color:var(--soft)}
.prompt{font-weight:900;text-align:center;margin:4px 0 10px;padding:6px 12px;border-radius:10px;background:linear-gradient(90deg,transparent,#fff2a8 12%,#fff2a8 88%,transparent)}
.frame{border:3px solid var(--fc,var(--blue));border-radius:18px;background:#fff;padding:clamp(8px,2.2vw,16px)}
.grid{--k:1;display:grid;gap:clamp(6px,1.8vw,12px);grid-template-columns:repeat(var(--cols),minmax(0,1fr));max-width:calc(var(--maxw) * var(--k));margin:0 auto}
@container (max-width:600px){.grid{grid-template-columns:repeat(var(--pcols),minmax(0,1fr));max-width:var(--pmaxw)}}
.card{position:relative;aspect-ratio:1;border:0;padding:0;background:none;perspective:700px;container-type:inline-size;touch-action:manipulation}
.card .in{position:absolute;inset:0;transition:transform .35s ease;transform-style:preserve-3d}
.card.up .in{transform:rotateY(180deg)}
.side{position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.back{display:grid;place-items:center;border:3px solid #6b4422;
  background:repeating-linear-gradient(0deg,#0000 0 10px,#7a4b2433 10px 12px),repeating-linear-gradient(90deg,#0000 0 10px,#7a4b2433 10px 12px),linear-gradient(135deg,var(--tan),var(--tan2))}
.back .lens{width:62%;aspect-ratio:1;overflow:hidden;border-radius:50%;background:#fff;border:5px solid var(--ink);display:grid;place-items:center;box-shadow:inset -4px -4px 0 #dfe9f2}
.back .lens img{width:56%;height:auto;display:block}
.back.img{border-color:var(--ink);background:#fff}
.back.img img{width:100%;height:100%;object-fit:cover;display:block}
.back.ph{border:2px dashed #b9ad9a;background:repeating-linear-gradient(45deg,#f4efe6 0 10px,#ece5d8 10px 20px);font-size:11px;line-height:1.2;font-weight:700;color:var(--soft);text-align:center;padding:4px}
.front{transform:rotateY(180deg);background:#fff;border:3px solid var(--ink);display:grid;place-items:center}
.front img{width:88%;height:88%;object-fit:contain;display:block}
.front .word{font:900 clamp(10px,15cqw,30px)/1.1 Lato,sans-serif;}
.front .word.s{font-size:clamp(12px,21cqw,40px)}.front .word.m{font-size:clamp(11px,17cqw,34px)}
.front .word{text-align:center;padding:3px;overflow-wrap:normal;word-break:keep-all;hyphens:none;color:var(--ink)}
.front .sw{position:absolute;inset:10%;border-radius:12%;box-shadow:inset 0 -6px 0 #0002;display:grid;place-items:center}
.front .sw svg{width:46%;height:46%;fill:#fff;stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round}
.front .snd{display:grid;place-items:center;width:100%;height:100%;color:var(--purple)}
.front .snd svg{width:52%;min-width:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.card.sel .front{border-color:var(--blue);box-shadow:0 0 0 4px #1e7fd855}
.card.done .front{border-color:var(--green);box-shadow:0 0 0 4px #26a54844}
.card.done::after{content:"";position:absolute;right:-6px;top:-6px;width:24px;height:24px;border-radius:50%;border:2px solid #fff;
  background:var(--green) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5 9-10'/%3E%3C/svg%3E") center/70% no-repeat}
.card.nope .in{animation:nope .4s}
@keyframes nope{25%{transform:rotateY(180deg) translateX(-5px)}75%{transform:rotateY(180deg) translateX(5px)}}
.card.pop .in{animation:pop .45s}
@keyframes pop{50%{transform:rotateY(180deg) scale(1.08)}}
.grid.open .front{border-width:4px}
.boardfoot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap}
.found{display:flex;gap:6px;flex-wrap:wrap}
.found i{width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);background:#fff;transition:background .2s}
.found i.on{background:var(--yellow)}

/* landscape screens: keep the whole board in view (cards size to the screen height) */
@media (min-aspect-ratio:1/1){.grid{max-width:min(calc(var(--maxw) * var(--k)),max(300px,calc((100vh - 250px) * var(--cols) / var(--rows))))}}
/* classroom-size screens: a wider page and bigger cards */
@media (min-width:1100px) and (min-height:700px){.app{max-width:1100px}.grid{--k:1.6}.top h1{font-size:42px}.boardhead .t b{font-size:28px}.prompt{font-size:20px}}

/* ---------- win ---------- */
.win{position:fixed;inset:0;z-index:20;display:none;place-items:center;background:#0e1a36e6;padding:16px;overflow:auto}
.win.on{display:grid}
.wcard{background:var(--paper);border-radius:20px;max-width:440px;width:100%;padding:18px;text-align:center;border:4px solid var(--yellow);position:relative;z-index:1}
.wcard h2{font-size:clamp(30px,8vw,42px);margin:4px 0 6px;color:var(--red);text-shadow:2px 2px 0 var(--ink);outline:none}
.wcard .key{width:70%;margin:6px auto 10px;border-radius:12px;overflow:hidden;box-shadow:0 6px 14px #0004;transform:rotate(-2deg)}
.wcard .key img{display:block;width:100%;height:auto}
.wcard .key.ph{aspect-ratio:1}
.wcard .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.conf{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.conf i{position:absolute;top:-30px;width:10px;height:16px;border-radius:2px;animation:fall linear forwards}
.conf i.qm{width:auto;height:auto;background:none!important;font:400 28px "Luckiest Guy","Arial Black",sans-serif;color:var(--yellow);text-shadow:2px 2px 0 #000}
@keyframes fall{to{transform:translateY(110vh) rotate(540deg)}}
.toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 16px;border-radius:12px;font-size:15px;font-weight:700;z-index:30;display:none;max-width:90vw;text-align:center}
.toast.on{display:block}
.msg{display:grid;place-items:center;min-height:60vh;text-align:center;font-weight:700;padding:24px}
@media (prefers-reduced-motion:reduce){.card .in{transition:none}.conf{display:none}.card.nope .in,.card.pop .in{animation:none}}
`;

function boot(host, root, base, data) {
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const url = (p) => (p ? new URL(p, base).href : null);
  const MODEL = data.faces, RUNGS = MODEL.rungs, T = MODEL.timing_ms || {};
  const SONGS = (data.songs && data.songs.songs) || {};
  const showAll = host.hasAttribute('show-disabled-faces');
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const songOf = (f) => (f.song && SONGS[f.song] && SONGS[f.song].audio ? SONGS[f.song] : null);
  // A face reaches kids only when it is switched on AND every slot is filled (no placeholders in production)
  const complete = (f) => !!(f.enabled && f.key_art && f.card_back && songOf(f));
  const FACE_IDS = Object.keys(MODEL.faces).filter((k) => showAll || complete(MODEL.faces[k]));
  const titleOf = (f) => (songOf(f) ? songOf(f).title : f.title);  // song titles come from the Songs collection
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const kindName = (f, kind) => (kind === 'img' ? f.noun : kind === 'word' ? f.word_noun : 'sound');
  const roundName = (f, kinds) => `${cap(kindName(f, kinds[0]))} ↔ ${kindName(f, kinds[1])}`;
  const roundsOf = (faceId, rung) => (MODEL.faces[faceId].rounds || {})[rung] || {};

  if (!FACE_IDS.length) { $('.app').innerHTML = '<div class="msg">Match It! is getting ready. Check back soon.</div>'; return { destroy() {} }; }

  // ---------- saved choices ----------
  const st = { face: FACE_IDS[0], rung: 'littles', round: null };
  try {
    const p = JSON.parse(localStorage.getItem(SAVE_KEY)) || {};
    if (FACE_IDS.includes(p.face)) st.face = p.face;
    if (RUNGS[p.rung]) st.rung = p.rung;
    if (p.round) st.round = p.round;
  } catch (e) { /* first visit */ }
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } };
  const fixRound = () => { const r = Object.keys(roundsOf(st.face, st.rung)); if (!r.includes(st.round)) st.round = r[0] || null; };
  fixRound();

  // ---------- audio ----------
  let ac = null;
  function tone(notes, type = 'sine', gain = 0.12) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      let t = ac.currentTime;
      notes.forEach(([f, d]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8;
      });
    } catch (e) { /* no Web Audio: silent */ }
  }
  function unlockTones() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); } catch (e) { /* no Web Audio */ } }
  const SFX = {
    flip: () => tone([[520, 0.08]], 'triangle', 0.08),
    match: () => tone([[660, 0.12], [880, 0.18]], 'triangle', 0.14),
    win: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]], 'triangle', 0.14),
  };
  const song = $('#song');
  const vo = $('#voice');
  let primeTok = 0;
  // iPhones only let a sound play later if it was started from a tap, so the last matching tap quietly starts and stops
  // the win line and the song; the win screen can then play them a moment later.
  function prime(el, src) {
    if (!src) return;
    if (el.getAttribute('src') !== src) el.src = src;
    const tok = ++primeTok; el._prime = tok; el.muted = true;
    const p = el.play();
    const done = () => { if (el._prime !== tok) return; el._prime = 0; el.pause(); try { el.currentTime = 0; } catch (e) { /* not loaded */ } el.muted = false; };
    if (p && p.then) p.then(done, () => { if (el._prime === tok) { el._prime = 0; el.muted = false; } }); else done();
  }
  const unprime = (el) => { el._prime = 0; el.muted = false; };

  let playingNow = false;
  function emitAudio(on) {
    if (playingNow === on) return; playingNow = on;
    host.dispatchEvent(new CustomEvent('game-audio', { detail: { playing: on }, bubbles: true, composed: true }));
    if (on) announce(song);
  }
  // Tell the site music player which of OUR elements is starting, so its one-sound-at-a-time rule fades everything else
  // but leaves this sound alone (with no element it fades every sound on the page, the game's own song included).
  function announce(el) { window.dispatchEvent(new CustomEvent('tm-media-play', { detail: { el, source: 'match-it' } })); hushPage(); }
  function hushPage() {  // pause any other audio on the page (site music player included) while the game's audio plays
    const media = []; const walk = (r) => { for (const el of r.querySelectorAll('*')) { if (el instanceof HTMLMediaElement) media.push(el); if (el.shadowRoot && el !== host) walk(el.shadowRoot); } };
    try { walk(document); } catch (e) { /* ignore */ }
    media.forEach((m) => { if (!m.paused) m.pause(); });
  }
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

  function songBtnHTML() { return song.paused ? `${ICON.play}<span>Play the song</span>` : `${ICON.pause}<span>Pause the song</span>`; }
  function syncSongBtns() {
    const on = !song.paused && !song._prime;
    const b = $('#songBtn'); b.classList.toggle('playing', on); b.setAttribute('aria-pressed', String(on)); b.innerHTML = on ? `${ICON.pause}<span>Pause the song</span>` : `${ICON.note}<span>Play the song</span>`;
    const w = $('#wSong'); if (w) w.innerHTML = on ? `${ICON.pause}<span>Pause the song</span>` : `${ICON.play}<span>Play the song</span>`;
    emitAudio(on);
  }
  ['play', 'pause', 'ended'].forEach((e) => song.addEventListener(e, () => { if (!song._prime) syncSongBtns(); }));
  // a voice clip over the game's own song: the site music is already faded, and announcing would fade the song
  vo.addEventListener('play', () => { if (!vo._prime && (song.paused || song._prime)) announce(vo); });

  function playSong(fromStart) {
    const s = songOf(MODEL.faces[st.face]);
    if (!s) return;
    unprime(song);
    if (song.getAttribute('src') !== s.audio) song.src = s.audio;
    if (fromStart) { try { song.currentTime = 0; } catch (e) { /* not loaded yet */ } }
    const p = song.play();
    if (p && p.catch) p.catch(() => { syncSongBtns(); toast('Tap Play the song to start the music.'); });
  }
  function stopSong() { unprime(song); song.pause(); }
  let voTok = 0;
  // one voice clip at a time: a new one replaces the one playing
  function voice(src, onEnd) {
    const tok = ++voTok; unprime(vo);
    if (!src) { if (onEnd) onEnd(false); return; }
    if (vo.getAttribute('src') !== src) vo.src = src;
    try { vo.currentTime = 0; } catch (e) { /* not loaded yet */ }
    if (onEnd) {
      let fired = false; const fire = (ok) => { if (fired || tok !== voTok) return; fired = true; vo.removeEventListener('ended', ended); onEnd(ok); };
      const ended = () => fire(true); vo.addEventListener('ended', ended);
      setTimeout(() => fire(true), 6000);  // a clip that stalls never holds the song back for long
      const p = vo.play(); if (p && p.catch) p.catch(() => fire(false));
    } else { const p = vo.play(); if (p && p.catch) p.catch(() => {}); }
  }
  function stopVoice() { voTok++; unprime(vo); vo.pause(); }

  // ---------- screens ----------
  function show(id) {
    $$('.screen').forEach((s) => { s.hidden = s.id !== id; });
    if (id !== 'board') { stopSong(); stopVoice(); }
    const sc = host.parentElement; if (sc && sc.scrollTop) sc.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  const exitBtn = $('.exitbtn');
  if (exitBtn) exitBtn.onclick = () => { stopSong(); stopVoice(); host.dispatchEvent(new CustomEvent('game-exit', { bubbles: true, composed: true })); };
  $('#boardBack').onclick = () => { closeWin(); renderPicker(); show('pick'); };

  // ---------- picker ----------
  const banner = MODEL.picker_banner;
  if (banner && banner.image) { const b = $('#banner'); b.src = url(banner.image); b.alt = banner.alt || ''; b.hidden = false; }
  function renderPicker() {
    $('#faces').innerHTML = FACE_IDS.map((k) => {
      const f = MODEL.faces[k];
      const art = f.key_art ? `<span class="art"><img src="${esc(url(f.key_art))}" alt=""></span>` : '<span class="art ph">Album art<br>not supplied yet</span>';
      return `<button class="face" data-face="${esc(k)}" aria-pressed="${st.face === k}">${art}<b>${esc(titleOf(f))}</b><small>${esc(f.album)}</small>${complete(f) ? '' : '<em>Test only: off for kids</em>'}</button>`;
    }).join('');
    $('#rungs').innerHTML = Object.entries(RUNGS).map(([k, r]) => {
      const n = r.draw === 'full-bank' ? MODEL.faces[st.face].bank.length : r.pairs;
      return `<button class="rung" data-rung="${esc(k)}" aria-pressed="${st.rung === k}">
        <span class="dot" style="background:${esc(r.color)}" aria-hidden="true">${n}</span>
        <span><b>${esc(r.label)} · Ages ${esc(r.ages)}</b><span class="sub">${n} pairs · ${r.mode === 'open' ? 'cards face up' : 'memory (face down)'}</span></span></button>`;
    }).join('');
    fixRound();
    const f = MODEL.faces[st.face], rounds = Object.entries(roundsOf(st.face, st.rung));
    $('#rounds').innerHTML = rounds.length > 1
      ? `${rounds.map(([k, kinds]) => `<button class="chip" data-round="${esc(k)}" aria-pressed="${st.round === k}">${esc(roundName(f, kinds))}</button>`).join('')}`
      : rounds.length ? `<span class="note">Round: ${esc(roundName(f, rounds[0][1]))}</span>` : '';
    $$('[data-face]').forEach((b) => { b.onclick = () => { st.face = b.dataset.face; save(); renderPicker(); }; });
    $$('[data-rung]').forEach((b) => { b.onclick = () => { st.rung = b.dataset.rung; save(); renderPicker(); }; });
    $$('[data-round]').forEach((b) => { b.onclick = () => { st.round = b.dataset.round; save(); renderPicker(); }; });
  }
  $('#start').onclick = () => { if (!st.round) return; save(); deal(); show('board'); unlockTones(); };

  // ---------- engine ----------
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function faceHTML(kind, item) {
    if (kind === 'word') { const L = Math.max(...item.word.split(' ').map((w) => w.length)); return `<span class="word${L <= 6 ? ' s' : L <= 8 ? ' m' : ''}">${esc(item.word)}</span>`; }
    if (kind === 'sound') return `<span class="snd">${ICON.speaker}</span>`;
    if (item.color) return `<span class="sw" style="background:${esc(item.color)}"><svg viewBox="0 0 24 24" aria-hidden="true">${item.shape_svg || ''}</svg></span>`;
    return `<img src="${esc(url(item.image))}" alt="" draggable="false">`;
  }
  function backHTML(f) {
    const b = f.card_back;
    if (b && b.style === 'detective-plaid') return `<div class="side back"><div class="lens"><img src="${esc(url(b.mark))}" alt="" draggable="false"></div></div>`;
    if (b && b.style === 'image' && b.image) return `<div class="side back img"><img src="${esc(url(b.image))}" alt="" draggable="false"></div>`;
    return '<div class="side back ph">Card back<br>not supplied yet</div>';
  }
  function promptFor(f, r, kinds) {
    if (kinds.includes('sound')) return `Flip a speaker card to hear it, then find its ${f.noun}.`;
    if (kinds.includes('word')) return `Match each ${f.word_noun} to its ${f.noun}.${r.mode === 'memory' ? ' Flip two at a time.' : ''}`;
    return r.mode === 'open' ? 'Tap a card, then tap its match.' : 'Flip two cards. Same same? They stay. Different? They flip back.';
  }

  let game = null;
  const cardEl = (i) => $(`#grid .card[data-i="${i}"]`);
  function deal() {
    closeWin(); stopVoice();
    const f = MODEL.faces[st.face], r = RUNGS[st.rung], kinds = roundsOf(st.face, st.rung)[st.round];
    const n = r.draw === 'full-bank' ? f.bank.length : Math.min(r.pairs, f.bank.length);
    const items = shuffle(f.bank.slice()).slice(0, n);
    const cards = shuffle(items.flatMap((it) => kinds.map((k) => ({ id: it.id, kind: k, item: it, done: false }))));
    game = { cards, open: r.mode === 'open', sel: null, flipped: [], lock: false, done: 0, pairs: n, seq: (game ? game.seq : 0) + 1 };
    $('#bTitle').textContent = titleOf(f);
    $('#bSub').textContent = `${f.album} · ${r.label} · ${roundName(f, kinds)}`;
    $('#prompt').textContent = promptFor(f, r, kinds);
    $('#frame').style.setProperty('--fc', f.frame_color || '#1e7fd8');
    $('#songBtn').hidden = !songOf(f);
    const g = $('#grid');
    g.style.setProperty('--cols', r.cols || 4); g.style.setProperty('--maxw', `${r.max_width || 600}px`);
    g.style.setProperty('--pcols', r.phone_cols || r.cols || 4); g.style.setProperty('--pmaxw', `${r.phone_max_width || r.max_width || 600}px`);
    g.style.setProperty('--rows', Math.ceil(cards.length / (r.cols || 4)));
    g.classList.toggle('open', game.open);
    g.innerHTML = cards.map((c, i) => `<button class="card${game.open ? ' up' : ''}" data-i="${i}" aria-label="${game.open ? esc(c.item.word) : 'Face-down card'}">
      <span class="in">${backHTML(f)}<span class="side front">${faceHTML(c.kind, c.item)}</span></span></button>`).join('');
    $$('#grid .card').forEach((el) => { el.onclick = () => tap(+el.dataset.i, el); });
    $('#found').innerHTML = Array.from({ length: n }, () => '<i></i>').join('');
    setFound();
  }
  function setFound() { $('#found').setAttribute('aria-label', `${game.done} of ${game.pairs} pairs found`); }
  function say(c) { if (c.kind === 'sound') voice(url(c.item.voice)); }
  function matched(a, b) {
    [a, b].forEach((i) => { const c = game.cards[i]; c.done = true; const e = cardEl(i); e.classList.add('done', 'pop'); e.setAttribute('aria-label', `${c.item.word}, matched`); });
    game.done++; SFX.match();
    $('#found').children[game.done - 1].classList.add('on'); setFound();
    $('#live').textContent = `Match! ${game.done} of ${game.pairs} pairs found.`;
    if (game.done === game.pairs) {
      const f = MODEL.faces[st.face], s = songOf(f);
      // this tap is the last one before the win screen: let its sounds play there (see prime)
      prime(vo, url(f.win_voice)); if (s && song.paused) prime(song, s.audio);
      const seq = game.seq; setTimeout(() => { if (game && game.seq === seq) win(); }, T.win_delay ?? 700);
    }
  }
  function tap(i, e) {
    const c = game.cards[i];
    if (!c || c.done || game.lock) return;
    if (game.open) {                     // Littles: all face up; tap one, then its match
      say(c);
      if (game.sel === null) { game.sel = i; e.classList.add('sel'); SFX.flip(); return; }
      if (game.sel === i) { e.classList.remove('sel'); game.sel = null; return; }
      const s = game.sel;
      if (game.cards[s].id === c.id) { cardEl(s).classList.remove('sel'); game.sel = null; matched(s, i); }
      else { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), T.open_miss_wiggle ?? 400); } // gentle wiggle; the first pick stays
      return;
    }
    if (e.classList.contains('up')) return;   // memory
    e.classList.add('up'); e.setAttribute('aria-label', c.item.word); SFX.flip(); say(c);
    game.flipped.push(i);
    if (game.flipped.length < 2) return;
    const [a, b] = game.flipped; game.flipped = [];
    if (game.cards[a].id === game.cards[b].id) { matched(a, b); return; }
    game.lock = true; const seq = game.seq;
    setTimeout(() => {
      if (!game || game.seq !== seq) return;
      [a, b].forEach((k) => { const x = cardEl(k); x.classList.remove('up'); x.setAttribute('aria-label', 'Face-down card'); });
      game.lock = false;
    }, T.miss_flip_back ?? 1100);
  }
  $('#restart').onclick = () => deal();
  $('#songBtn').onclick = () => { if (!song.paused && !song._prime) stopSong(); else playSong(false); };

  // ---------- win ----------
  function confetti() {
    if (reduced()) return;
    const box = $('#conf'), cols = ['#e5352b', '#f7941d', '#ffcc29', '#26a548', '#1e7fd8', '#8e44ad'];
    box.innerHTML = Array.from({ length: 70 }, (_, k) => { const q = k % 7 === 0; return `<i class="${q ? 'qm' : ''}" style="left:${Math.random() * 100}%;background:${cols[k % 6]};animation-duration:${2.2 + Math.random() * 2}s;animation-delay:${Math.random() * 0.8}s">${q ? '?' : ''}</i>`; }).join('');
    setTimeout(() => { box.innerHTML = ''; }, 5200);
  }
  let winOpen = false, lastFocus = null;
  function win() {
    const f = MODEL.faces[st.face], s = songOf(f), r = RUNGS[st.rung];
    $('#winSub').textContent = `Same same! Every ${f.noun} found its match.`;
    const k = $('#winKey');
    k.className = `key${f.key_art ? '' : ' ph'}`;
    k.innerHTML = f.key_art ? `<img src="${esc(url(f.key_art))}" alt="${esc(f.album)} cover">` : 'Album art<br>not supplied yet';
    $('#winSong').innerHTML = s ? `<button class="pill" id="wSong">${songBtnHTML()}</button>` : '';
    if (s) $('#wSong').onclick = () => { if (!song.paused && !song._prime) stopSong(); else playSong(false); };
    lastFocus = root.activeElement;
    $('#win').classList.add('on'); winOpen = true;
    $('#winH').focus({ preventScroll: true });
    confetti(); SFX.win();
    host.dispatchEvent(new CustomEvent('game-finish', { detail: { face: st.face, rung: st.rung, round: st.round, pairs: game.pairs }, bubbles: true, composed: true }));
    const seq = game.seq;
    const startSong = () => { if (winOpen && game && game.seq === seq && s) playSong(true); };
    // Miss Tot's win line, then the song when the line ends (500ms after, if there is no line)
    setTimeout(() => {
      if (!winOpen || game.seq !== seq) return;
      if (!f.win_voice) { setTimeout(startSong, T.song_without_win_voice ?? 500); return; }
      voice(url(f.win_voice), (ok) => { if (ok) startSong(); else setTimeout(startSong, T.song_without_win_voice ?? 500); });
    }, T.win_voice_delay ?? 250);
  }
  function closeWin() {
    if (!winOpen) return;
    winOpen = false; $('#win').classList.remove('on'); $('#conf').innerHTML = ''; stopSong(); stopVoice();
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }
  $('#again').onclick = () => { stopSong(); deal(); const first = $('#grid .card'); if (first) first.focus({ preventScroll: true }); };
  $('#other').onclick = () => { closeWin(); renderPicker(); show('pick'); };
  $('#win').addEventListener('keydown', (e) => {   // keep keyboard focus inside the win dialog
    if (e.key === 'Escape') { e.preventDefault(); $('#other').click(); return; }
    if (e.key !== 'Tab') return;
    const f = $$('#win button'); if (!f.length) return;
    const first = f[0], last = f[f.length - 1], a = root.activeElement;
    if (e.shiftKey && (a === first || a === $('#winH'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
  const onVis = () => { if (document.hidden) { stopSong(); stopVoice(); } };
  document.addEventListener('visibilitychange', onVis);

  // ---------- boot ----------
  renderPicker(); show('pick');
  return {
    destroy() { stopSong(); stopVoice(); emitAudio(false); document.removeEventListener('visibilitychange', onVis); if (ac) ac.close().catch(() => {}); game = null; },
    get debug() {
      return { st, get game() { return game; }, deal, win, show, renderPicker, MODEL, SONGS, FACE_IDS,
        start(face, rung, round) { if (face) st.face = face; if (rung) st.rung = rung; if (round) st.round = round; fixRound(); deal(); show('board'); },
        solve(leave = 0) { // test helper: match every pair (but `leave`)
          const ids = [...new Set(game.cards.filter((c) => !c.done).map((c) => c.id))].slice(0, Math.max(0, game.done < game.pairs ? game.pairs - game.done - leave : 0));
          ids.forEach((id) => { const [a, b] = game.cards.map((c, i) => [c, i]).filter(([c]) => c.id === id).map(([, i]) => i); [a, b].forEach((i) => cardEl(i).classList.add('up')); matched(a, b); });
        } };
    },
  };
}

const MARKUP = `
<div class="app">
  <section class="screen" id="pick" hidden>
    <div class="top">%%EXIT%%<h1 class="disp">Match It!</h1></div>
    <img class="banner" id="banner" alt="" hidden>
    <div class="step" id="s1">1 · Pick a song</div>
    <div class="faces" id="faces" role="group" aria-labelledby="s1"></div>
    <div class="step" id="s2">2 · Pick a level</div>
    <div class="rungs" id="rungs" role="group" aria-labelledby="s2"></div>
    <div class="rounds" id="rounds" role="group" aria-label="Round"></div>
    <div class="startrow"><button class="pill go" id="start">${ICON.play}Start matching</button></div>
  </section>
  <section class="screen" id="board" hidden>
    <div class="boardhead">
      <button class="iconbtn" id="boardBack" aria-label="Back to song and level">${ICON.back}</button>
      <div class="t"><b class="disp" id="bTitle"></b><span id="bSub"></span></div>
      <button class="pill" id="songBtn" aria-pressed="false">${ICON.note}<span>Play the song</span></button>
    </div>
    <div class="prompt" id="prompt"></div>
    <div class="frame" id="frame"><div class="grid" id="grid"></div></div>
    <div class="boardfoot"><div class="found" id="found" role="img"></div><button class="pill" id="restart">${ICON.shuffle}Shuffle and restart</button></div>
    <div class="sr" id="live" aria-live="polite"></div>
  </section>
</div>
<div class="win" id="win" role="dialog" aria-modal="true" aria-labelledby="winH">
  <div class="conf" id="conf"></div>
  <div class="wcard">
    <h2 class="disp" id="winH" tabindex="-1">You found them all!</h2>
    <div id="winSub" style="font-weight:700"></div>
    <div class="key" id="winKey"></div>
    <div id="winSong"></div>
    <div class="row">
      <button class="pill go" id="again">Play again</button>
      <button class="pill" id="other">Pick another song</button>
    </div>
  </div>
</div>
<div class="toast" id="toast" role="status"></div>
<audio id="song" preload="none"></audio>
<audio id="voice" preload="auto"></audio>`;

const fontsLoaded = new Set();
function loadFonts(base) {
  // @font-face inside a shadow root is ignored by browsers, so fonts are added to the page itself
  if (typeof FontFace !== 'undefined') {
    for (const [weight, file] of [[700, 'lato-700.woff2'], [900, 'lato-900.woff2']]) {
      const u = new URL(`fonts/${file}`, base).href;
      if (fontsLoaded.has(u)) continue;
      fontsLoaded.add(u);
      const f = new FontFace('Lato', `url(${u}) format("woff2")`, { weight: String(weight), display: 'swap' });
      f.load().then((ff) => document.fonts.add(ff)).catch(() => {});
    }
  }
  const gf = 'https://fonts.googleapis.com/css2?family=Luckiest+Guy&display=swap';
  if (!document.querySelector(`link[href="${gf}"]`)) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = gf; document.head.appendChild(l);
  }
}

class MatchIt extends HTMLElement {
  // Closed shadow root: the site music player (musc-player.js) looks inside open shadow roots for any <audio> that is
  // playing and fades it out, which cut the game's own song off about a second after it started. Closed, the game's
  // audio is out of its reach; the game still announces itself (tm-media-play) so the site music fades out.
  constructor() { super(); this.shadow = this.attachShadow({ mode: 'closed' }); }
  async connectedCallback() {
    if (this.api || this._booting) return;
    this._booting = true;
    const base = new URL(this.getAttribute('data-url') || './', SCRIPT_URL || location.href);
    loadFonts(base);
    const exit = this.getAttribute('exit-label');
    this.shadow.innerHTML = `<style>${CSS}</style>${MARKUP.replace('%%EXIT%%', exit ? `<button class="iconbtn exitbtn" aria-label="${esc(exit)}">${ICON.back}</button>` : '')}`;
    let faces = null; let songs = null;
    try {
      [faces, songs] = await Promise.all([
        fetch(new URL('faces.json', base)).then((r) => r.json()),
        fetch(new URL('songs.json', base)).then((r) => r.json()).catch(() => ({ songs: {} })),
      ]);
    } catch (e) { console.error('match-it: could not load faces.json', e); }
    this._booting = false;
    if (!this.isConnected) return;
    if (!faces) { this.shadow.querySelector('.app').innerHTML = '<div class="msg">Match It! didn’t load. Check the internet and try again.</div>'; return; }
    this.api = boot(this, this.shadow, base, { faces, songs });
    this.ready = true;
  }
  disconnectedCallback() {
    if (this.api) { this.api.destroy(); this.api = null; this.ready = false; this.shadow.innerHTML = ''; }
  }
  get __mi() { return this.api ? Object.assign(this.api.debug, { root: this.shadow }) : undefined; }
}
if (!customElements.get('match-it')) customElements.define('match-it', MatchIt);
})();

// <all-through-the-town> — All Through The Town, the Wheels On The Bus game for totsmots.com (Kids mode > Games). Ages 3–5.
// The lesson is listening and sequencing: kids act out each verse in the order the Tots Mots recording sings it
// (wheels, doors, people, driver, babies, parents; the wheels come back in every chorus). Never the traditional rhyme:
// there are no wipers and no horn verse. The horn is a tap toy in the Bus Garage only.
// Miss Tot speaks every instruction; on-screen words are for the grown-ups. Plain JavaScript, no build step,
// one self-contained custom element (shadow DOM), same shell as Coin Crew Market and Match It!.
//
// Screens: title → level select (Littles / Standard) → Levels 1–5 → win → next level, replay or the Bus Garage.
//   1 Make It Go (Part 2)       the song waits (loops the section) until each wheels / doors gesture is done
//   2 Find It (Part 6)          hear a verse, tap its picture (4 cards, Littles 2)
//   3 Bus Ride Order (Part 5)   hear the song, put wheels, doors, people, driver in order
//   4 Remember the Ride (Part 3) all six verses, then the cards hide and the kid rebuilds the order
//   5 Drive the Route (Part 4)  the whole song; the bus stops at each verse and the song is the clock (Standard)
//   Bus Garage                  tap-to-fill coloring page; pieces unlock as levels are finished
//
// Files next to this script (all data, no values copied into code):
//   songs.json              the takes: p2-p6 one per level, p7 the Bus Garage loop (p2, p3 from the Wix Songs collection
//                           via tools/pull-song.mjs; p4-p7 unreleased),
//                           per-take offsetSeconds for nudging the section map by ear
//   data/song-maps.json     Barry's section maps (15 sections per take), the timing data
//   data/miss-tot-script.csv every Miss Tot line: file, exact text (shown in the speech bubble), where it plays
//   data/levels.json        each level's take, sections and rules per mode
//   garage/                 coloring-bus.png (line art), regions.png (region IDs in the red channel), pieces.json
//   art/ voice/ sfx/        Arthur's art (WebP), Miss Tot's 100 lines, Barry's 27 sound effects
//   songs-local/            (this PC only, never pushed) the MP3 takes, used when a take has no hosted link
// Attributes: exit-label (set inside Kids mode: shows a back button on the title, fires game-exit), data-url (folder
//   holding the files above), progress (a member's saved progress as JSON, set by the site), logged-in.
// Events: game-audio {playing}, game-exit, game-finish {level, mode, stars}, progress-change {progress} (the site saves it
//   to the member's data; guests are saved on the device in localStorage "allthroughthetown-v1").
// Test switches (page address): ?local plays the songs-local copies, ?unlock opens every level, ?level=N&mode=lit|std
//   starts a level after the first tap, ?garage opens the Garage, ?fast makes listening parts short, ?debug exposes window.__attt (testing only).
// No ads, purchases, outbound links or data collection.
(() => {
if (customElements.get('all-through-the-town')) return;
const SCRIPT_URL = (typeof document !== 'undefined' && (document.currentScript?.src ||
  [...document.querySelectorAll('script[src]')].map((s) => s.src).find((u) => /all-through-the-town\.js(\?|$)/.test(u)))) || '';
const SAVE_KEY = 'allthroughthetown-v1';
const W = 1194, H = 834;
const QS = new URLSearchParams(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Verses, in the recording's order. n = offset into the per-verse Miss Tot rows (19 + n = "The wheels!", etc.).
const VERSE = {
  wheels:  { n: 0, panel: '20-panel-wheels',  label: 'Wheels',  sfx: 'wheel-spin',        color: '#4FC3F7' },
  doors:   { n: 1, panel: '21-panel-doors',   label: 'Doors',   sfx: 'door-open',         color: '#9BE07A' },
  people:  { n: 2, panel: '22-panel-people',  label: 'People',  sfx: 'footsteps-shuffle', color: '#B78CF0' },
  driver:  { n: 3, panel: '23-panel-driver',  label: 'Driver',  sfx: 'seat-plop',         color: '#F48FB1' },
  babies:  { n: 4, panel: '24-panel-babies',  label: 'Babies',  sfx: 'baby-coo-giggle',   color: '#FFB74D' },
  parents: { n: 5, panel: '25-panel-parents', label: 'Parents', sfx: 'calm-chime',        color: '#FFE082' },
};
const ROW = { name: 19, thats: 25, find: 31, doStd: 37, doLit: 43, done: 49 };
const line = (kind, v) => ROW[kind] + VERSE[v].n;
const PRAISE = [11, 12, 13, 14, 15];
const NUMBER = [73, 74, 75, 76, 77, 78];
const PALETTE = [
  ['Yellow', '#FFC928'], ['Red', '#E53935'], ['Orange', '#F59E0B'], ['Green', '#43A047'],
  ['Sky blue', '#4FC3F7'], ['Blue', '#1565C0'], ['Purple', '#8E5BD9'], ['Brown', '#8D5A3B'],
];
const LOCKED_GREY = [217, 221, 227];

const IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/><path d="M19 6a8.5 8.5 0 010 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7"/><path d="M19 6a8.5 8.5 0 010 12"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/></svg>',
  bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="3"/><path d="M3 11h18"/><circle cx="7.5" cy="18.5" r="1.8"/><circle cx="16.5" cy="18.5" r="1.8"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
  key: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="15" cy="24" r="10" fill="#FFC928" stroke="#1E2A4A" stroke-width="3"/><circle cx="15" cy="24" r="3.5" fill="#fff" stroke="#1E2A4A" stroke-width="2.5"/><path d="M25 24h18v6M37 24v5" fill="none" stroke="#1E2A4A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rotate: '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="14" width="32" height="20" rx="4"/><path d="M36 6a14 14 0 0 1 6 10M42 16l-4-1M12 42a14 14 0 0 1-6-10M6 32l4 1"/></svg>',
};

const CSS = `
:host{--ink:#1E2A4A;--blue:#1565C0;--sky:#4FC3F7;--pink:#F48FB1;--sun:#FFC928;--sunDeep:#E0A800;--cream:#FFFDF6;--green:#2E7D32;--orange:#E65100}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:host{display:block;position:relative;width:100%;height:100%;min-height:320px;background:#0E3550;color:var(--ink);font-family:Nunito,ui-rounded,system-ui,sans-serif;overflow:hidden;overscroll-behavior:none;contain:content}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0;touch-action:manipulation}
button:focus-visible,[tabindex]:focus-visible{outline:4px solid var(--blue);outline-offset:3px}
img{display:block;user-select:none;-webkit-user-drag:none;pointer-events:none}
.f{font-family:Fredoka,ui-rounded,system-ui,sans-serif}
#stage{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;overflow:hidden;background:var(--cream);touch-action:none;user-select:none;-webkit-user-select:none}
#screen{position:absolute;inset:0}
.scr{position:absolute;inset:0;display:flex;flex-direction:column;padding:24px 36px 128px;gap:16px}
.cover{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}

/* round buttons */
.rb{width:64px;height:64px;flex:none;border-radius:50%;border:4px solid var(--sky);background:#fff;display:grid;place-items:center;color:var(--ink);box-shadow:0 4px 0 rgba(30,42,74,.12)}
.rb svg{width:30px;height:30px}
.rb:active{transform:translateY(2px);box-shadow:none}
.rb.pink{border-color:var(--pink)}
.rb.off{background:var(--pink);color:var(--ink)}
.pill{height:60px;padding:0 22px 0 16px;border-radius:999px;border:4px solid var(--pink);background:#fff;display:flex;align-items:center;gap:10px;font-family:Fredoka,sans-serif;font-weight:600;font-size:20px;flex:none}
.pill svg{width:26px;height:26px}
.top{display:flex;align-items:center;gap:18px;min-height:64px}
.ttl{flex:1;min-width:0}
.ttl .h{font-family:Fredoka,sans-serif;font-weight:700;font-size:32px;line-height:1}
.ttl .s{font-size:16px;font-weight:800;color:#4B5563;margin-top:4px}

/* Miss Tot bubble (every screen) */
#bubble{position:absolute;left:36px;right:36px;bottom:18px;height:94px;display:flex;align-items:center;gap:16px;background:#fff;border-radius:28px;padding:12px 22px 12px 14px;box-shadow:0 5px 0 rgba(30,42,74,.12);z-index:20;transition:opacity .3s}
#bubble .mt{width:62px;height:62px;border-radius:50%;background:var(--pink);display:grid;place-items:center;flex:none;color:var(--ink)}
#bubble .mt svg{width:32px;height:32px}
#bubble.talk .mt{animation:talk .5s ease-in-out infinite alternate}
@keyframes talk{to{transform:scale(1.1);box-shadow:0 0 0 8px rgba(244,143,177,.35)}}
#bubble .lab{font-size:13px;font-weight:800;color:#8A3A5C;letter-spacing:.5px}
#bubble .txt{font-family:Fredoka,sans-serif;font-weight:600;font-size:26px;line-height:1.12;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#bubble .side{margin-left:auto;font-weight:800;font-size:16px;color:#4B5563;white-space:nowrap}
#bubble.quiet .txt{opacity:.55}
#stage.nobubble #bubble{opacity:0;pointer-events:none}

/* stars */
.stars{display:flex;gap:4px}
.stars svg{width:22px;height:22px;fill:#F59E0B}
.stars svg.off{fill:none;stroke:#F59E0B;stroke-width:2}

/* TITLE */
#title .logo{position:absolute;left:50%;top:26px;width:720px;transform:translateX(-50%);filter:drop-shadow(0 6px 0 rgba(30,42,74,.18))}
#title .tbus{position:absolute;left:70px;bottom:150px;width:600px;animation:busin 1.2s cubic-bezier(.2,.9,.3,1.1) both}
@keyframes busin{from{transform:translateX(-760px)}}
#title .tbus.go{animation:busout 1.1s cubic-bezier(.6,0,.8,.4) forwards}
@keyframes busout{to{transform:translateX(1500px)}}
.bigplay{position:absolute;right:120px;bottom:210px;height:120px;padding:0 54px 0 40px;border-radius:999px;background:var(--sun);color:var(--ink);font-family:Fredoka,sans-serif;font-weight:700;font-size:52px;display:flex;align-items:center;gap:16px;box-shadow:0 10px 0 var(--sunDeep),0 18px 30px rgba(30,42,74,.3);animation:pulse 1.8s ease-in-out infinite}
.bigplay svg{width:54px;height:54px}
.bigplay:active{transform:translateY(6px);box-shadow:0 4px 0 var(--sunDeep)}
@keyframes pulse{50%{transform:scale(1.05)}}
.exitbtn{position:absolute;left:36px;top:24px;z-index:5}

/* LEVEL SELECT */
.mode{display:flex;background:#EAF6FD;border-radius:999px;padding:6px;gap:4px;flex:none}
.mode button{height:52px;padding:0 22px;border-radius:999px;font-family:Fredoka,sans-serif;font-weight:600;font-size:20px}
.mode button[aria-pressed=true]{background:var(--blue);color:#fff}
.hero{position:relative;height:250px;border-radius:28px;overflow:hidden;border:6px solid var(--sky);flex:none;background:#bfe6fb}
.hero .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%}
.hero .hbus{position:absolute;left:50%;bottom:10px;height:190px;transform:translateX(-50%);filter:drop-shadow(0 8px 6px rgba(30,42,74,.25))}
.road{position:relative;flex:1;display:flex;flex-direction:column;justify-content:flex-end}
.road .strip{position:absolute;left:0;right:0;bottom:118px;height:26px;background:#6B7280;border-radius:13px}
.road .strip i{position:absolute;left:20px;right:20px;top:11px;border-top:4px dashed #fff}
.tiles{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}
.tile{position:relative;background:#fff;border:5px solid var(--c);border-radius:24px;padding:10px;display:flex;flex-direction:column;gap:7px;box-shadow:0 5px 0 rgba(30,42,74,.1);text-align:left;min-height:210px}
.tile .pic{position:relative;height:100px;border-radius:16px;overflow:hidden;background:#eef}
.tile .pic img{width:100%;height:100%;object-fit:cover}
.tile .num{position:absolute;top:6px;left:6px;width:38px;height:38px;border-radius:50%;background:var(--d);color:#fff;font-family:Fredoka,sans-serif;font-weight:700;font-size:22px;display:grid;place-items:center}
.tile .nm{font-family:Fredoka,sans-serif;font-weight:600;font-size:20px;line-height:1.1}
.tile.locked .pic img{filter:saturate(.3) brightness(1.05)}
.tile .lk{position:absolute;inset:0;display:grid;place-items:center}
.tile .lk span{width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.92);display:grid;place-items:center}
.tile .lk svg{width:26px;height:26px}
.tile.next{transform:translateY(-8px);box-shadow:0 0 0 6px #FFE082,0 5px 0 rgba(30,42,74,.1)}
.tile .go{align-self:flex-start;background:var(--green);color:#fff;border-radius:999px;padding:3px 14px;font-family:Fredoka,sans-serif;font-weight:600;font-size:16px}
.tile.garage{background:#FFF8E1;border:5px dashed #F59E0B}
.tile.garage .pic{background:#fff}
.tile.garage .pic img{object-fit:contain}
.tile .sm{font-size:13px;font-weight:800;color:#4B5563}
.bar{height:10px;border-radius:5px;background:#FFE0B2;overflow:hidden}
.bar i{display:block;height:100%;background:#F59E0B;border-radius:5px}
.wig{animation:wig .45s ease-in-out}
@keyframes wig{20%{transform:rotate(-6deg)}40%{transform:rotate(6deg)}60%{transform:rotate(-4deg)}80%{transform:rotate(3deg)}}

/* cards (Levels 1-4) */
.card{position:relative;border-radius:24px;border:6px solid var(--c,#4FC3F7);overflow:hidden;background:#fff;box-shadow:0 6px 0 rgba(30,42,74,.12)}
.card > img{width:100%;height:100%;object-fit:cover}
.card.btn{cursor:pointer}
.card.btn:active{transform:scale(.98)}
.glow{box-shadow:0 0 0 8px #FFE082,0 0 34px 10px rgba(255,201,40,.9) !important;animation:glowp 1s ease-in-out infinite alternate}
@keyframes glowp{to{box-shadow:0 0 0 12px #FFE082,0 0 44px 16px rgba(255,201,40,.75)}}
.card.ok::after,.slot .tick{content:"";position:absolute;right:8px;bottom:8px;width:44px;height:44px;border-radius:50%;background:var(--green) url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>') center/24px no-repeat;border:4px solid #fff}
.card.dim{opacity:.45;filter:saturate(.6)}
.pop{animation:pop .4s cubic-bezier(.3,1.7,.5,1)}
@keyframes pop{0%{transform:scale(.85)}100%{transform:scale(1)}}
.card.back{background:var(--c)}
.card.back > img{opacity:0}
.card.back::before{content:"?";position:absolute;inset:0;display:grid;place-items:center;font-family:Fredoka,sans-serif;font-weight:700;font-size:72px;color:#fff;text-shadow:0 3px 0 rgba(30,42,74,.25)}
.flip{animation:flip .45s ease-in-out}
@keyframes flip{50%{transform:scaleX(0)}}
.drag{position:absolute;z-index:50;pointer-events:none;transform:rotate(-5deg) scale(1.04);box-shadow:0 22px 30px rgba(30,42,74,.3)}
.slot{position:relative;border-radius:24px;border:6px dashed #C9CED6;background:#fff;display:grid;place-items:center;overflow:hidden}
.slot .no{width:84px;height:84px;border-radius:50%;background:#fff;border:5px solid #C9CED6;color:#9AA1AC;font-family:Fredoka,sans-serif;font-weight:700;font-size:48px;display:grid;place-items:center}
.slot.now{border-color:var(--d);background:var(--l,#F0E8FC);box-shadow:0 0 0 8px #FFF3C4}
.slot.now .no{border-color:var(--d);color:var(--d)}
.slot.hot{background:#FFF3C4}
.slot .badge{position:absolute;top:8px;left:8px;width:46px;height:46px;border-radius:50%;background:var(--d);border:4px solid #fff;color:#fff;font-family:Fredoka,sans-serif;font-weight:700;font-size:26px;display:grid;place-items:center;z-index:2}
.slot.filled{border-style:solid;border-color:var(--c)}
.slot.filled > img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.slot.hidden{border-style:solid;border-color:var(--d);background:var(--d)}
.slot.hidden::before{content:"?";font-family:Fredoka,sans-serif;font-weight:700;font-size:64px;color:#fff}
.tray{flex:1;background:#fff;border-radius:30px;border:4px solid var(--l,#D5F2C4);padding:16px 22px;display:flex;align-items:center;justify-content:center;gap:22px;min-height:0}
.tray .card{width:230px;height:158px;flex:none}
.tray .card.wait{opacity:.55;filter:saturate(.6)}
.tray .listen{order:-1;flex:none}
.listen{display:flex;align-items:center;gap:14px;font-family:Fredoka,sans-serif;font-weight:600;font-size:22px;color:var(--d)}
.eq{display:flex;gap:5px;align-items:flex-end;height:44px}
.eq i{width:9px;border-radius:5px;background:var(--d);animation:eq .9s ease-in-out infinite alternate}
.eq i:nth-child(2){animation-delay:-.3s}.eq i:nth-child(3){animation-delay:-.6s}.eq i:nth-child(4){animation-delay:-.15s}
@keyframes eq{from{height:10px}to{height:44px}}
.eq.stop i{animation:none;height:10px}

/* level 1 stop strip */
.strip1{display:flex;gap:10px;align-items:center}
.chip{width:58px;height:58px;border-radius:50%;border:4px solid #fff;overflow:hidden;opacity:.5;flex:none;position:relative;background:#fff}
.chip img{width:100%;height:100%;object-fit:cover}
.chip.now{opacity:1;border-color:var(--blue);box-shadow:0 0 0 5px #FFE082}
.chip.done{opacity:1;border-color:var(--green)}
.chip.done::after{content:"";position:absolute;inset:0;background:rgba(46,125,50,.55) url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>') center/30px no-repeat}
.chip.miss{opacity:1;border-color:#C9CED6;filter:grayscale(.8)}
.chip.ch{width:auto;height:34px;padding:0 12px;border-radius:999px;display:flex;align-items:center;font-weight:900;font-size:13px;color:var(--blue);background:#fff}
.chip.ch.now{background:#FFE082}

/* ACTION (a verse to act out) */
.act{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
.act .bgi{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.act .bgi.soft{opacity:.38}
.spr{position:absolute;touch-action:none}
.spr > img{width:100%;height:100%;object-fit:contain}
.tap{cursor:pointer}
.spr.glow{border-radius:30px}
.ring{position:absolute;pointer-events:none}
.guide{position:absolute;pointer-events:none;width:54px;height:54px;border-radius:50%;background:#FFE082;border:6px solid #fff;box-shadow:0 3px 8px rgba(30,42,74,.3);display:grid;place-items:center}
.guide::after{content:"";width:18px;height:18px;border-radius:50%;background:#F59E0B}
.spin{animation:spin .55s linear 3}
@keyframes spin{to{transform:rotate(360deg)}}
.zone{position:absolute;border:5px dashed rgba(255,255,255,.95);border-radius:24px;background:rgba(21,101,192,.18);pointer-events:none}
.zone.hot{background:rgba(255,224,130,.45)}
.meter{position:absolute;width:56px;border-radius:28px;background:#fff;border:5px solid #fff;box-shadow:0 4px 0 rgba(30,42,74,.15);overflow:hidden}
.meter i{position:absolute;left:0;right:0;bottom:0;border-radius:22px;background:linear-gradient(0deg,#43A047,#FFC928 55%,#E53935)}
.dots{position:absolute;display:flex;gap:10px}
.dots i{width:22px;height:22px;border-radius:50%;background:#fff;border:4px solid #F59E0B}
.dots i.on{background:#F59E0B}
.hop{transition:left .5s cubic-bezier(.3,1.4,.5,1),top .5s cubic-bezier(.3,1.4,.5,1),width .5s,height .5s}

/* LEVEL 5 */
.route{background:#fff;border-radius:28px;padding:12px 20px;display:flex;flex-direction:column;gap:10px;box-shadow:0 5px 0 rgba(30,42,74,.1)}
.rstops{position:relative;height:60px}
.rstops .ln{position:absolute;left:20px;right:20px;top:23px;height:14px;border-radius:7px;background:#E5E7EB}
.rstops .ln i{display:block;height:100%;border-radius:7px;background:#FFB74D;transition:width .4s}
.rstops .row{position:absolute;inset:0;display:flex;justify-content:space-between;align-items:center}
.rs{width:56px;height:56px;border-radius:50%;border:4px solid #C9CED6;overflow:hidden;background:#fff;display:grid;place-items:center;position:relative}
.rs img{width:100%;height:100%;object-fit:cover;opacity:.6}
.rs svg{width:26px;height:26px}
.rs.now{border:5px solid var(--orange);box-shadow:0 0 0 6px #FFE082}
.rs.now img,.rs.done img,.rs.miss img{opacity:1}
.rs.done{border-color:var(--green)}
.rs.done::after{content:"";position:absolute;right:-2px;bottom:-2px;width:24px;height:24px;border-radius:50%;background:#F59E0B url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="white"/></svg>') center/16px no-repeat;border:2px solid #fff}
.rs.miss{border-color:#9AA1AC;filter:grayscale(.7)}
.scene{position:relative;flex:1;border-radius:30px;overflow:hidden;border:6px solid #FFB74D;background:#bfe6fb}
.scene .town{position:absolute;inset:0;background-repeat:repeat-x;background-size:auto 100%;background-position:0 60%}
.bus5{position:absolute;left:24px;bottom:84px;width:540px;transition:transform .5s}
.bus5 .b{width:100%}
.bus5.drive .b{animation:bob .32s ease-in-out infinite alternate}
@keyframes bob{to{transform:translateY(-4px)}}
.bus5 .wh{position:absolute;border-radius:50%}
.bus5.drive .wh{animation:spin .5s linear infinite}
.bus5 .pw{position:absolute}
.actcard{position:absolute;right:16px;top:14px;width:540px;height:400px;background:#fff;border-radius:26px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 10px 24px rgba(30,42,74,.25);transition:transform .45s cubic-bezier(.3,1.4,.5,1),opacity .3s;z-index:5}
.actcard.off{transform:translateX(620px);opacity:0;pointer-events:none}
.actcard .hd{display:flex;align-items:center;justify-content:space-between;height:44px}
.actcard .hd b{font-family:Fredoka,sans-serif;font-weight:700;font-size:26px;color:var(--orange)}
.clock{width:52px;height:52px;flex:none}
.actcard .box{position:relative;flex:1;border-radius:18px;border:5px solid var(--c);overflow:hidden}
.prog{position:absolute;left:18px;right:18px;bottom:12px;background:rgba(255,255,255,.94);border-radius:999px;padding:8px 18px 8px 10px;display:flex;align-items:center;gap:12px;z-index:4}
.prog .ic{width:38px;height:38px;border-radius:50%;background:var(--orange);display:grid;place-items:center;color:#fff;flex:none}
.prog .ic svg{width:20px;height:20px}
.prog .tr{flex:1;height:14px;border-radius:7px;background:#FFE0B2;overflow:hidden}
.prog .tr i{display:block;height:100%;width:0;background:var(--orange)}
.prog .tm{font-weight:900;font-size:16px;min-width:96px;text-align:right}
.keybtn{position:absolute;left:600px;top:120px;width:150px;height:150px;border-radius:50%;background:#fff;border:8px solid var(--sun);box-shadow:0 8px 0 var(--sunDeep);display:grid;place-items:center;z-index:5}
.keybtn svg{width:100px;height:100px}
.keybtn.turn svg{animation:turn .5s ease-in-out forwards}
@keyframes turn{to{transform:rotate(80deg)}}
.walker{position:absolute;bottom:40px;height:180px;z-index:3;transition:opacity .4s}
.walker > img{height:100%;width:auto}
.walker.wave{animation:wave .6s ease-in-out}
@keyframes wave{25%{transform:translateY(-26px) rotate(-6deg)}50%{transform:translateY(0)}75%{transform:translateY(-14px) rotate(5deg)}}
.token{position:absolute;width:70px;height:70px;z-index:30;pointer-events:none;fill:#F59E0B;filter:drop-shadow(0 4px 4px rgba(30,42,74,.3));transition:left .8s cubic-bezier(.5,0,.3,1),top .8s cubic-bezier(.5,0,.3,1),transform .8s}

/* WIN */
#win .panel{margin:auto;width:760px;background:#fff;border-radius:36px;padding:30px 40px;display:flex;flex-direction:column;align-items:center;gap:18px;box-shadow:0 10px 0 rgba(30,42,74,.12)}
#win .wst{display:flex;gap:18px}
#win .wst svg{width:110px;height:110px;fill:#E5E7EB;transition:transform .4s cubic-bezier(.3,1.8,.5,1)}
#win .wst svg.on{fill:#F59E0B;transform:scale(1.15) rotate(-8deg)}
#win .panel .h{font-family:Fredoka,sans-serif;font-weight:700;font-size:46px;color:var(--orange)}
#win .piece{display:flex;align-items:center;gap:16px;background:#FFF8E1;border:4px dashed #F59E0B;border-radius:24px;padding:10px 20px 10px 10px;font-family:Fredoka,sans-serif;font-weight:600;font-size:22px}
#win .piece img{width:120px;height:66px;object-fit:contain;background:#fff;border-radius:14px}
#win .btns{display:flex;gap:16px}
.bb{height:76px;padding:0 34px;border-radius:999px;font-family:Fredoka,sans-serif;font-weight:700;font-size:28px;display:flex;align-items:center;gap:12px;box-shadow:0 6px 0 rgba(30,42,74,.25)}
.bb svg{width:30px;height:30px}
.bb.y{background:var(--sun);color:var(--ink);box-shadow:0 6px 0 var(--sunDeep)}
.bb.g{background:var(--green);color:#fff;box-shadow:0 6px 0 #1B5E20}
.bb.w{background:#fff;color:var(--ink);border:4px solid #E5E7EB}
.bb:active{transform:translateY(4px)}
.confetti{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:40}
.confetti i{position:absolute;top:-20px;width:14px;height:20px;border-radius:3px;animation:fall 2.6s linear forwards}
@keyframes fall{to{transform:translateY(900px) rotate(720deg)}}

/* GARAGE */
.gwrap{flex:1;display:flex;gap:24px;min-height:0}
.gframe{position:relative;width:700px;border-radius:30px;border:6px solid #FFB74D;background:#fff;overflow:hidden;display:grid;place-items:center}
.gframe canvas{width:676px;height:338px;touch-action:none;cursor:pointer}
.gchip{position:absolute;display:flex;align-items:center;gap:6px;background:var(--ink);color:#fff;border-radius:999px;padding:5px 12px 5px 7px;font-weight:800;font-size:13px;transform:translate(-50%,-50%);pointer-events:none;white-space:nowrap}
.gchip svg{width:18px;height:18px}
.horn{position:absolute;right:16px;bottom:14px;display:flex;flex-direction:column;align-items:center;gap:2px}
.horn button{width:104px;height:104px;border-radius:50%;border:6px solid var(--pink);overflow:hidden;background:#fff;box-shadow:0 6px 0 #FBD3E0}
.horn button img{width:100%;height:100%;object-fit:contain;transform:scale(1.12)}
.horn span{font-family:Fredoka,sans-serif;font-weight:600;font-size:18px;color:#C2185B}
.horn button.bounce{animation:hb .3s cubic-bezier(.3,1.8,.5,1)}
@keyframes hb{50%{transform:scale(.86)}}
.gside{flex:1;display:flex;flex-direction:column;gap:14px;min-width:0}
.gbox{background:#fff;border-radius:26px;padding:14px 18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 5px 0 rgba(30,42,74,.08)}
.gbox .h{font-family:Fredoka,sans-serif;font-weight:600;font-size:22px}
.pal{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.pal button{height:62px;border-radius:18px;border:4px solid #fff;box-shadow:0 0 0 2px #E5E7EB}
.pal button[aria-pressed=true]{border:5px solid var(--ink);box-shadow:0 0 0 3px #fff,0 0 0 5px var(--ink)}
.gbtns{display:flex;gap:12px}
.gbtns button{flex:1;height:54px;border-radius:999px;border:3px solid #E5E7EB;background:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-family:Fredoka,sans-serif;font-weight:600;font-size:18px}
.gbtns svg{width:22px;height:22px}
.plist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px;font-weight:800;font-size:16px}
.plist div{display:flex;align-items:center;gap:8px}
.plist svg{width:22px;height:22px}
.plist .y svg{color:var(--green)}
.plist .n{color:#6B7280}
.drive{height:70px;border-radius:999px;background:var(--green);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;font-family:Fredoka,sans-serif;font-weight:700;font-size:26px;box-shadow:0 6px 0 #1B5E20;flex:none}
.drive svg{width:30px;height:30px}

#rot{position:absolute;inset:0;z-index:100;background:rgba(14,53,80,.92);display:none;place-items:center}
#rot svg{width:120px;height:120px;animation:rot 2s ease-in-out infinite}
@keyframes rot{50%{transform:rotate(-90deg)}}
:host(.portrait) #rot{display:grid}
#rot button{position:absolute;inset:0}
#loading{position:absolute;inset:0;display:grid;place-items:center;font-family:Fredoka,sans-serif;font-weight:600;font-size:28px;color:var(--ink);background:var(--cream);z-index:90}
`;

/* ================= STATE, DATA, SAVING ================= */
let host = null, root = null, stage = null, BASE = '';
let scale = 1;
const D = { songs: {}, maps: {}, lines: {}, levels: [], verseSections: {}, pieces: [], garage: null };
const S = {
  mode: 'std', mute: false, visits: 0, updatedAt: 0,
  prog: { std: { stars: {}, paint: {} }, lit: { stars: {}, paint: {} } },
  lastPraise: 0, painted: null, paintedFor: '',
};
const url = (p) => new URL(p, BASE).href;
const art = (n) => url(`art/${n}.webp`);
const P = () => S.prog[S.mode];
const UNLOCK_ALL = QS.has('unlock');
const FAST = QS.has('fast');
function unlocked(n) { return UNLOCK_ALL || n === 1 || (P().stars[n - 1] || 0) > 0; }
function piecesOpen(mode = S.mode) { const st = S.prog[mode].stars; return D.pieces.filter((p) => UNLOCK_ALL || (st[p.unlockAfter] || 0) > 0); }

function parseCSV(t) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
async function loadData() {
  const j = (p) => fetch(url(p)).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
  const [songs, maps, csv, levels, pieces] = await Promise.all([
    j('songs.json'), j('data/song-maps.json'), fetch(url('data/miss-tot-script.csv')).then((r) => r.text()),
    j('data/levels.json'), j('garage/pieces.json')]);
  D.songs = songs.songs;
  for (const t of maps.tracks) D.maps[t.mp3_320k] = t;
  const rows = parseCSV(csv); const hdr = rows.shift().map((h) => h.trim().toLowerCase());
  const iN = hdr.indexOf('#'), iF = hdr.indexOf('filename'), iT = hdr.indexOf('spoken text'), iW = hdr.findIndex((h) => h.startsWith('where'));
  for (const r of rows) if (r[iN]) D.lines[+r[iN]] = { file: r[iF], text: r[iT], where: r[iW] };
  D.levels = levels.levels; D.verseSections = levels.verseSections;
  D.pieces = pieces.pieces; D.garageInfo = pieces;
}
// sections of a take with its offsetSeconds applied: [{name, start, end}]
function sections(take) {
  const s = D.songs[take], m = D.maps[s.map], o = +s.offsetSeconds || 0;
  return m.sections.map((x) => ({ name: x.name, start: Math.max(0, x.start + o), end: x.end + o }));
}
const sec = (take, name) => sections(take).find((x) => x.name === name);
function songDuration(take) { const s = D.songs[take]; return D.maps[s.map]?.duration_seconds || s.duration || 120; }

function loadSave() {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!p) return;
    adopt(p);
  } catch (e) { /* no storage */ }
}
function adopt(p) {
  if (p.mode === 'std' || p.mode === 'lit') S.mode = p.mode;
  S.mute = !!p.mute; S.visits = +p.visits || 0; S.updatedAt = +p.updatedAt || 0;
  for (const m of ['std', 'lit']) if (p.prog?.[m]) S.prog[m] = { stars: { ...(p.prog[m].stars || {}) }, paint: { ...(p.prog[m].paint || {}) } };
}
function snapshot() { return { v: 1, mode: S.mode, mute: S.mute, visits: S.visits, updatedAt: S.updatedAt, prog: S.prog }; }
function save() {
  S.updatedAt = Date.now();
  const snap = snapshot();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); } catch (e) { /* no storage */ }
  host?.dispatchEvent(new CustomEvent('progress-change', { detail: { progress: snap }, bubbles: true, composed: true }));
}
// a member's progress from the site: the newer copy wins; stars never go down
function mergeRemote(json) {
  let r; try { r = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { return; }
  if (!r || !r.prog) return;
  const local = snapshot();
  if ((+r.updatedAt || 0) > (S.updatedAt || 0)) adopt(r);
  for (const m of ['std', 'lit']) for (const [k, v] of Object.entries(local.prog[m].stars)) S.prog[m].stars[k] = Math.max(v, S.prog[m].stars[k] || 0);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (e) { /* no storage */ }
}

/* ================= SCREEN SCOPES ================= */
// Every screen runs in a scope; leaving the screen ends it, so its timers, loops and async steps stop.
let SC = { alive: true, cleanup: [] };
function newScope() {
  SC.alive = false; for (const f of SC.cleanup) { try { f(); } catch (e) { /* ignore */ } }
  SC = { alive: true, cleanup: [], tick: null };
  return SC;
}
function later(ms, fn) { const sc = SC; const id = setTimeout(() => { if (sc.alive) fn(); }, ms); sc.cleanup.push(() => clearTimeout(id)); return id; }
function wait(ms) { return new Promise((res) => setTimeout(res, ms)); }

/* ================= AUDIO ================= */
const AU = { ax: null, master: null, duck: null, music: null, vox: null, sfx: null, buf: {}, vcur: null, unlocked: false };
const DUCK = Math.pow(10, -8 / 20);   // song down about 8 dB while Miss Tot speaks
const MUSIC_LEVEL = 0.9;
function audioCreate() {
  if (AU.ax) return;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ax = AU.ax = new C();
  AU.master = ax.createGain(); AU.master.gain.value = S.mute ? 0 : 1; AU.master.connect(ax.destination);
  AU.duck = ax.createGain(); AU.duck.connect(AU.master);
  AU.music = ax.createGain(); AU.music.gain.value = MUSIC_LEVEL; AU.music.connect(AU.duck);
  AU.vox = ax.createGain(); AU.vox.gain.value = 1; AU.vox.connect(AU.master);
  AU.sfx = ax.createGain(); AU.sfx.gain.value = 0.8; AU.sfx.connect(AU.master);
}
// iOS Safari needs the audio started inside a tap: the title's Play button (or any first tap) calls this
function audioUnlock() {
  audioCreate(); if (!AU.ax) return;
  if (AU.ax.state !== 'running') AU.ax.resume();
  if (!AU.unlocked) { const b = AU.ax.createBuffer(1, 1, 22050), s = AU.ax.createBufferSource(); s.buffer = b; s.connect(AU.ax.destination); s.start(0); AU.unlocked = true; }
}
function setMute(m) {
  S.mute = m; save();
  if (AU.master) { const n = AU.ax.currentTime; AU.master.gain.cancelScheduledValues(n); AU.master.gain.setTargetAtTime(m ? 0 : 1, n, 0.03); }
}
function loadBuf(u) {
  if (AU.buf[u]) return AU.buf[u];
  audioCreate();
  const p = (async () => {
    const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u);
    const ab = await r.arrayBuffer();
    return await new Promise((res, rej) => AU.ax.decodeAudioData(ab, res, rej));
  })();
  AU.buf[u] = p; p.catch(() => { delete AU.buf[u]; });
  return p;
}
const voiceUrl = (n) => url(`voice/${D.lines[n]?.file}`);
const sfxUrl = (name) => url(`sfx/${name}${/-loop$/.test(name) ? '.wav' : '.mp3'}`);
function preloadLines(list) { for (const n of list) if (D.lines[n]) loadBuf(voiceUrl(n)).catch(() => {}); }
function preloadSfx(list) { for (const n of list) loadBuf(sfxUrl(n)).catch(() => {}); }

// --- Miss Tot: one line at a time. A new line cuts the one playing; a list (paired lines) plays back to back. ---
let vTok = 0;
function duckDown() { if (!AU.duck) return; const n = AU.ax.currentTime, g = AU.duck.gain; g.cancelScheduledValues(n); g.setTargetAtTime(DUCK, n, 0.03); }
function duckUp() { if (!AU.duck) return; const n = AU.ax.currentTime, g = AU.duck.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(1, n + 0.3); }
function cutVoice() { const c = AU.vcur; AU.vcur = null; if (c) { try { c.s.onended = null; c.s.stop(); } catch (e) { /* ended */ } c.done(false); } }
function say(...list) { return sayList(list.flat()); }
async function sayList(list) {
  const tok = ++vTok; cutVoice();
  for (const n of list) {
    if (tok !== vTok) return false;
    const ok = await playLine(n, tok);
    if (!ok) return false;
  }
  if (tok === vTok) { duckUp(); talking(false); }
  return tok === vTok;
}
function playLine(n, tok) {
  return new Promise((done) => {
    const ln = D.lines[n]; if (!ln) { done(true); return; }
    bubble(ln.text, true);
    loadBuf(voiceUrl(n)).then((buf) => {
      if (tok !== vTok) { done(false); return; }
      if (!AU.ax) { setTimeout(() => done(tok === vTok), 1400); return; }
      const s = AU.ax.createBufferSource(); s.buffer = buf; s.connect(AU.vox);
      duckDown(); s.start(AU.ax.currentTime + 0.02);
      const me = { s, done }; AU.vcur = me;
      s.onended = () => { if (AU.vcur === me) AU.vcur = null; done(tok === vTok); };
    }).catch(() => setTimeout(() => done(tok === vTok), 1200));
  });
}
function stopVoice() { vTok++; cutVoice(); duckUp(); talking(false); }
const speaking = () => !!AU.vcur;
// play after the current line ends (up to 4 s), for lines that must not cut an answer line
function sayNext(...list) {
  if (!speaking()) return say(...list);
  const sc = SC, t0 = performance.now();
  return new Promise((res) => { const iv = setInterval(() => { if (!sc.alive) { clearInterval(iv); res(false); return; } if (!speaking() || performance.now() - t0 > 4000) { clearInterval(iv); res(say(...list)); } }, 120); sc.cleanup.push(() => clearInterval(iv)); });
}
function praise() { let n; do { n = PRAISE[(Math.random() * PRAISE.length) | 0]; } while (n === S.lastPraise); S.lastPraise = n; return n; }

// --- sound effects: over everything, at their delivered levels ---
function sfx(name, { loop = false, gain = 1 } = {}) {
  const h = { dead: false, stop() {} };
  if (!AU.ax) return h;
  loadBuf(sfxUrl(name)).then((b) => {
    if (h.dead) return;
    const s = AU.ax.createBufferSource(); s.buffer = b; s.loop = loop;
    const g = AU.ax.createGain(); g.gain.value = gain; s.connect(g); g.connect(AU.sfx); s.start();
    h.s = s; h.g = g;
  }).catch(() => {});
  h.stop = (fade = 0.15) => { h.dead = true; if (h.s) { const n = AU.ax.currentTime; h.g.gain.setTargetAtTime(0, n, fade / 3); try { h.s.stop(n + fade + 0.05); } catch (e) { /* stopped */ } } };
  return h;
}

// --- the song: streamed through an <audio> element into the mix (so it can be ducked). If it cannot load, a silent
//     clock with the take's length stands in, so the level still runs. ---
const SONG = { el: null, take: null, virtual: false, vStart: 0, vAt: 0, vRun: false, playing: false, fadeTo: null };
function songUrl(take) { const s = D.songs[take]; return (!QS.has('local') && s.audio) ? s.audio : url(s.local); }
function songLoad(take) {
  if (SONG.take === take && SONG.el) return;
  songStop();
  SONG.take = take; SONG.virtual = false; SONG.vAt = 0; SONG.vRun = false;
  SONG.missing = !D.songs[take].audio && !QS.has('local');   // not hosted yet: the game keeps time silently
  const el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.src = songUrl(take);
  el.addEventListener('error', () => { if (SONG.el === el) { SONG.virtual = true; SONG.vAt = el.currentTime || 0; if (SONG.playing) { SONG.vStart = performance.now() - SONG.vAt * 1000; SONG.vRun = true; } } });
  SONG.el = el;
  try { const node = AU.ax.createMediaElementSource(el); node.connect(AU.music); SONG.node = node; } catch (e) { /* plays straight out */ }
}
// call inside a tap so iOS lets the element play later without one
function songPrime() { const el = SONG.el; if (!el) return; const p = el.play(); if (p && p.then) p.then(() => { if (!SONG.playing) el.pause(); }).catch(() => {}); }
function songTime() {
  if (!SONG.el) return 0;
  if (SONG.virtual) return SONG.vRun ? (performance.now() - SONG.vStart) / 1000 : SONG.vAt;
  return SONG.el.currentTime;
}
function songPlay(from = null) {
  if (!SONG.el) return;
  if (from != null) songSeek(from);
  SONG.playing = true;
  if (AU.music) { const n = AU.ax.currentTime, g = AU.music.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(MUSIC_LEVEL, n + 0.15); }
  if (SONG.virtual) { SONG.vStart = performance.now() - SONG.vAt * 1000; SONG.vRun = true; }
  else { const p = SONG.el.play(); if (p && p.catch) p.catch(() => { SONG.virtual = true; SONG.vAt = SONG.el.currentTime || 0; SONG.vStart = performance.now() - SONG.vAt * 1000; SONG.vRun = true; }); }
  gameAudio(true);
}
function songSeek(t) {
  if (SONG.virtual) { SONG.vAt = t; SONG.vStart = performance.now() - t * 1000; return; }
  try { SONG.el.currentTime = t; } catch (e) { /* not seekable yet */ }
}
function songPause(fade = 0.4) {
  if (!SONG.el || !SONG.playing) return;
  SONG.playing = false;
  if (SONG.virtual) { SONG.vAt = songTime(); SONG.vRun = false; gameAudio(false); return; }
  const el = SONG.el;
  if (AU.music && fade > 0) {
    const n = AU.ax.currentTime, g = AU.music.gain; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + fade);
    setTimeout(() => { if (!SONG.playing && SONG.el === el) el.pause(); }, fade * 1000 + 30);
  } else el.pause();
  gameAudio(false);
}
function songStop() {
  if (SONG.el) { try { SONG.el.pause(); SONG.el.removeAttribute('src'); SONG.el.load(); } catch (e) { /* ignore */ } }
  try { SONG.node?.disconnect(); } catch (e) { /* ignore */ }
  SONG.el = null; SONG.node = null; SONG.take = null; SONG.playing = false; SONG.vRun = false;
  gameAudio(false);
}
let audioOn = false;
function gameAudio(on) {
  if (on === audioOn) return; audioOn = on;
  host?.dispatchEvent(new CustomEvent('game-audio', { detail: { playing: on }, bubbles: true, composed: true }));
  if (on) {
    window.dispatchEvent(new CustomEvent('tm-media-play', { detail: { el: SONG.el, source: 'all-through-the-town' } }));
    for (const m of document.querySelectorAll('audio,video')) if (m !== SONG.el && !m.paused) { try { m.pause(); } catch (e) { /* ignore */ } }
  }
}
function stopAllSound() { stopVoice(); songStop(); for (const h of LOOPS) h.stop(); LOOPS.clear(); }
const LOOPS = new Set();
function loop(name, gain = 0.6) { const h = sfx(name, { loop: true, gain }); LOOPS.add(h); const st = h.stop; h.stop = (f) => { LOOPS.delete(h); st(f); }; return h; }

/* ================= SHARED UI ================= */
let bubbleEl = null;
function bubble(text, talk = false, side = '') {
  if (!bubbleEl) return;
  bubbleEl.querySelector('.txt').textContent = text || '';
  bubbleEl.querySelector('.side').textContent = side || '';
  talking(talk);
}
function bubbleSide(t) { if (bubbleEl) bubbleEl.querySelector('.side').textContent = t || ''; }
function talking(on) { if (!bubbleEl) return; bubbleEl.classList.toggle('talk', on); bubbleEl.classList.toggle('quiet', !on); }
const $ = (s, r = root) => r.querySelector(s);
const $$ = (s, r = root) => [...r.querySelectorAll(s)];
function starsHtml(n, of = 3) { let h = ''; for (let i = 0; i < of; i++) h += IC.star.replace('<svg', `<svg class="${i < n ? '' : 'off'}"`); return `<span class="stars" role="img" aria-label="${n} of ${of} stars">${h}</span>`; }
function toLocal(e, el) { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; }
function wiggle(el) { if (!el) return; el.classList.remove('wig'); void el.offsetWidth; el.classList.add('wig'); }
function confetti() {
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#FFC928', '#4FC3F7', '#F48FB1', '#9BE07A', '#B78CF0', '#FFB74D'];
  for (let i = 0; i < 70; i++) { const p = document.createElement('i'); p.style.left = Math.random() * W + 'px'; p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * 1.2) + 's'; p.style.animationDuration = (2 + Math.random() * 1.4) + 's'; c.appendChild(p); }
  stage.appendChild(c); setTimeout(() => c.remove(), 4500);
}
// any screen: 20 s with no taps plays line 009 (not while the song is the thing to listen to)
let lastInput = performance.now(), idleSaid = 0;
function idleCheck() {
  const now = performance.now();
  if (now - lastInput > 20000 && now - idleSaid > 60000 && !speaking() && !SC.listening && SC.idleOk !== false && AU.unlocked) { idleSaid = now; say(9); }
}

/* ================= VERSE ACTIONS ================= */
// makeAction(box, verse, {mode, onDone, onMiss, onInput}) draws one verse to act out inside box (a positioned element)
// and handles its gesture with pointer events (touch, pen and mouse). Standard = the verse's own movement; Littles = taps.
// A gesture that is close but not complete wiggles the sprite (onMiss) and never plays a fail sound.
// Keyboard: Enter / Space on a target completes it, as a tap would.
const ACTS = {};
const SIT = { '07-kid1-standing': '11-kid1-sitting', '08-kid2-standing': '12-kid2-sitting', '09-kid3-standing': '13-kid3-sitting', '10-kid4-standing': '14-kid4-sitting' };
function makeAction(box, verse, opt = {}) {
  const a = { verse, mode: opt.mode || S.mode, w: box.clientWidth, h: box.clientHeight, done: false, targets: [], raf: 0, off: [] };
  const el = document.createElement('div'); el.className = 'act'; box.appendChild(el); a.el = el;
  a.add = (html) => { el.insertAdjacentHTML('beforeend', html); return el.lastElementChild; };
  a.spr = (name, x, y, w, h, cls = '') => a.add(`<div class="spr ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><img src="${art(name)}" alt=""></div>`);
  a.on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); a.off.push(() => t.removeEventListener(ev, fn, o)); };
  a.input = () => opt.onInput?.();
  a.miss = (t) => { wiggle(t); opt.onMiss?.(); };
  a.win = () => { if (a.done) return; a.done = true; a.hint(false); opt.onDone?.(); };
  a.hint = (on = true) => { for (const t of a.targets) if (t.isConnected) t.classList.toggle('glow', on && !t.dataset.done); };
  a.destroy = () => { cancelAnimationFrame(a.raf); a.off.forEach((f) => f()); el.remove(); };
  a.key = (t, fn, label) => {
    t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', label);
    a.on(t, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); a.input(); fn(); } });
  };
  ACTS[verse](a);
  return a;
}
const ARROW2 = (w) => `<svg viewBox="0 0 180 48" width="${w}" height="${w * 48 / 180}"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M70 24H10m0 0l14-14M10 24l14 14M110 24h60m0 0l-14-14m14 14l-14 14" stroke="#fff" stroke-width="13"/><path d="M70 24H10m0 0l14-14M10 24l14 14M110 24h60m0 0l-14-14m14 14l-14 14" stroke="#1565C0" stroke-width="6"/></g></svg>`;
const ARROW1 = (w) => `<svg viewBox="0 0 120 48" width="${w}" height="${w * 48 / 120}"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24h100m0 0l-16-16m16 16l-16 16" stroke="#fff" stroke-width="13"/><path d="M8 24h100m0 0l-16-16m16 16l-16 16" stroke="#6A3FC0" stroke-width="6"/></g></svg>`;

// WHEELS (and every chorus): circular swipe on the wheel, passes at about 270 degrees of arc, either direction
ACTS.wheels = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi soft" src="${art('20-panel-wheels')}" alt="">`);
  const size = Math.min(w, h) * 0.72, cx = w / 2, cy = h / 2;
  const wh = a.spr('03-wheel', cx - size / 2, cy - size / 2, size, size, 'tap'); wh.style.borderRadius = '50%';
  a.targets.push(wh);
  const img = wh.firstElementChild; let rot = 0, guide;
  if (!lit) {
    const R = size * 0.64;
    guide = a.add(`<div class="ring" style="left:${cx - R}px;top:${cy - R}px;width:${2 * R}px;height:${2 * R}px"><svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="8 6" stroke-linecap="round"/><circle cx="50" cy="50" r="46" fill="none" stroke="#1565C0" stroke-width="2.4" stroke-dasharray="8 6" stroke-linecap="round"/><path d="M83 19l7-13 5 15z" fill="#1565C0" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><div style="position:absolute;inset:0;animation:spin 2.4s linear infinite"><div class="guide" style="left:calc(50% - 27px);top:-27px"></div></div></div>`);
  } else guide = a.add(`<div class="guide" style="left:${cx - 27}px;top:${cy - 27}px"></div>`);
  const success = () => { img.style.transform = ''; wh.classList.add('spin'); guide?.remove(); sfx('wheel-spin'); a.win(); };
  a.key(wh, () => { if (!a.done) success(); }, 'Spin the wheel');
  if (lit) { a.on(wh, 'pointerdown', () => { a.input(); if (!a.done) success(); }); return; }
  let drag = null;
  const polar = (e) => { const [px, py] = toLocal(e, a.el); return [Math.atan2(py - cy, px - cx), Math.hypot(px - cx, py - cy)]; };
  a.on(a.el, 'pointerdown', (e) => {
    if (a.done || drag) return; a.input();
    const [ang, r] = polar(e); if (r > size * 0.9) return;
    try { a.el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    drag = { id: e.pointerId, prev: ang, acc: 0 }; if (guide) guide.style.opacity = 0.3;
  });
  a.on(a.el, 'pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || a.done) return;
    const [ang, r] = polar(e); if (r < size * 0.08) return;
    let d = ang - drag.prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    drag.prev = ang; drag.acc += d; rot += d * 180 / Math.PI; img.style.transform = `rotate(${rot}deg)`;
    if (Math.abs(drag.acc) >= 1.5 * Math.PI) { drag = null; success(); }
  });
  const up = (e) => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (guide) guide.style.opacity = 1; if (!a.done) a.miss(wh); };
  a.on(a.el, 'pointerup', up); a.on(a.el, 'pointercancel', up);
};

// DOORS: pull apart, a one-finger swipe outward from the door seam or two fingers apart
ACTS.doors = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi" src="${art('26-town-background')}" alt="">`);
  const AR = 1766 / 834, bw = Math.min(w * 0.92, h * 0.8 * AR), bh = bw / AR, bx = (w - bw) / 2, by = h * 0.96 - bh;
  const bus = a.spr('01-bus-closed', bx, by, bw, bh, 'tap'); const img = bus.firstElementChild;
  const z = { x: bx + bw * 0.58, y: by + bh * 0.19, w: bw * 0.165, h: bh * 0.68 };
  const zone = a.add(`<div class="zone" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px"></div>`);
  a.targets.push(zone);
  const aw = Math.max(150, z.w * 2.2);
  const guide = lit ? a.add(`<div class="guide" style="left:${z.x + z.w / 2 - 27}px;top:${z.y + z.h / 2 - 27}px"></div>`)
    : a.add(`<div class="ring" style="left:${z.x + z.w / 2 - aw / 2}px;top:${z.y + z.h / 2 - aw * 24 / 180}px">${ARROW2(aw)}</div>`);
  const success = () => { img.src = art('02-bus-open'); zone.remove(); guide.remove(); sfx('door-open'); a.win(); };
  a.key(bus, () => { if (!a.done) success(); }, 'Open the doors');
  const inZone = (x, y, pad) => x >= z.x - pad && x <= z.x + z.w + pad && y >= z.y - pad && y <= z.y + z.h + pad;
  if (lit) { a.on(a.el, 'pointerdown', (e) => { a.input(); const [x, y] = toLocal(e, a.el); if (!a.done && (inZone(x, y, 60) || (x > bx && x < bx + bw && y > by && y < by + bh))) success(); }); return; }
  const pts = new Map(); let d0 = 0;
  const dist = () => { const [p, q] = [...pts.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
  a.on(a.el, 'pointerdown', (e) => {
    if (a.done) return; a.input();
    const [x, y] = toLocal(e, a.el); if (!inZone(x, y, pts.size ? 160 : 45)) return;
    try { a.el.setPointerCapture(e.pointerId); } catch (x2) { /* ignore */ }
    pts.set(e.pointerId, { x0: x, y0: y, x, y }); if (pts.size === 2) d0 = dist();
  });
  a.on(a.el, 'pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || a.done) return;
    [p.x, p.y] = toLocal(e, a.el);
    if (pts.size >= 2) { if (dist() - d0 >= 60) { pts.clear(); success(); } return; }
    const dx = p.x - p.x0, dy = p.y - p.y0;
    if (Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 1.2) { pts.clear(); success(); }
  });
  const up = (e) => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (!a.done && pts.size === 0) a.miss(bus); };
  a.on(a.el, 'pointerup', up); a.on(a.el, 'pointercancel', up);
};

// PEOPLE "move on back": drag each rider from the front to the back seats (Littles: tap and they hop back)
ACTS.people = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi" src="${art('04-bus-interior')}" alt="">`);
  const back = { x: w * 0.585, y: h * 0.14, w: w * 0.39, h: h * 0.82 };
  const zone = a.add(`<div class="zone" style="left:${back.x}px;top:${back.y}px;width:${back.w}px;height:${back.h}px"></div>`);
  const aw = w * 0.12; a.add(`<div class="ring" style="left:${w * 0.505 - aw / 2}px;top:${h * 0.5}px">${ARROW1(aw)}</div>`);
  const names = lit ? ['07-kid1-standing', '08-kid2-standing'] : ['07-kid1-standing', '08-kid2-standing', '09-kid3-standing'];
  const n = names.length, rh = h * 0.56, rw = rh * 0.63, frontW = w * 0.44;
  const riders = names.map((nm, i) => {
    const hx = w * 0.02 + i * (frontW - rw) / Math.max(1, n - 1), hy = h * 0.97 - rh - (i % 2) * h * 0.05;
    const sx = back.x + 6 + i * (back.w - 12 - rw) / Math.max(1, n - 1), sy = back.y + back.h - rh - 4 - (i % 2) * h * 0.03;
    const el = a.spr(nm, hx, hy, rw, rh, 'tap hop'); el.style.zIndex = 3 + i;
    const r = { el, home: [hx, hy], seat: [sx, sy], done: false };
    a.targets.push(el);
    a.key(el, () => settle(r), 'Move this rider to the back');
    return r;
  });
  const move = (r, [x, y], anim = true) => { r.el.classList.toggle('hop', anim); r.el.style.left = x + 'px'; r.el.style.top = y + 'px'; };
  function settle(r) {
    if (r.done || a.done) return; r.done = true; r.el.dataset.done = '1'; r.el.classList.remove('glow');
    move(r, r.seat); sfx('footsteps-shuffle');
    if (riders.every((q) => q.done)) { zone.classList.add('hot'); setTimeout(() => a.win(), 450); }
  }
  for (const r of riders) {
    if (lit) { a.on(r.el, 'pointerdown', () => { a.input(); settle(r); }); continue; }
    let d = null;
    a.on(r.el, 'pointerdown', (e) => {
      if (r.done || a.done) return; a.input();
      try { r.el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      const [x, y] = toLocal(e, a.el); d = { id: e.pointerId, ox: x - parseFloat(r.el.style.left), oy: y - parseFloat(r.el.style.top), x0: x, y0: y, moved: 0 };
      r.el.style.zIndex = 20; r.el.classList.remove('hop'); sfx('card-pickup', { gain: 0.6 });
    });
    a.on(r.el, 'pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const [x, y] = toLocal(e, a.el); d.moved = Math.max(d.moved, Math.hypot(x - d.x0, y - d.y0));
      move(r, [clamp(x - d.ox, -rw / 2, w - rw / 2), clamp(y - d.oy, -rh / 2, h - rh / 2)], false);
      zone.classList.toggle('hot', x > back.x && x < back.x + back.w && y > back.y && y < back.y + back.h);
    });
    const up = (e) => {
      if (!d || e.pointerId !== d.id) return;
      const [x, y] = toLocal(e, a.el), moved = d.moved; d = null; zone.classList.remove('hot'); r.el.style.zIndex = 5;
      if (x > back.x - 20 && x < back.x + back.w + 20 && y > back.y - 40 && y < back.y + back.h + 20) settle(r);
      else { move(r, r.home); a.miss(r.el); }
    };
    a.on(r.el, 'pointerup', up); a.on(r.el, 'pointercancel', up);
  }
};

// DRIVER "please sit down": tap each standing kid and they sit (Standard 3 kids, Littles 2)
ACTS.driver = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi" src="${art('04-bus-interior')}" alt="">`);
  const dh = h * 0.94, dw = dh * 0.644; a.spr('06-driver-sit-down', w * 0.01, h - dh, dw, dh);
  const names = lit ? ['08-kid2-standing', '09-kid3-standing'] : ['08-kid2-standing', '09-kid3-standing', '10-kid4-standing'];
  const n = names.length, kh = h * 0.64, kw = kh * 0.66, x0 = w * 0.34, span = w * 0.98 - x0 - kw;
  const kids = names.map((nm, i) => {
    const x = x0 + i * span / Math.max(1, n - 1), y = h * 0.97 - kh - (i % 2) * h * 0.04;
    const el = a.spr(nm, x, y, kw, kh, 'tap'); a.targets.push(el);
    const k = { el, nm, done: false };
    const sit = () => {
      if (k.done || a.done) return; k.done = true; el.dataset.done = '1'; el.classList.remove('glow');
      el.firstElementChild.src = art(SIT[nm]); el.classList.add('pop');
      sfx('seat-plop');
      if (kids.every((q) => q.done)) setTimeout(() => a.win(), 350);
    };
    a.on(el, 'pointerdown', () => { a.input(); sit(); });
    a.key(el, sit, 'Sit down');
    return k;
  });
};

// BABIES "wah, wah, wah": rock the baby, 3 slow left-right alternations of at least 40 px (each swing over 250 ms)
ACTS.babies = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi soft" src="${art('24-panel-babies')}" alt="">`);
  const ph = h * 0.94, pw = ph * 0.405, px = w / 2 - pw / 2, py = h - ph;
  const p = a.spr('17-baby-crying', px, py, pw, ph, 'tap'); p.style.transformOrigin = '50% 100%';
  a.targets.push(p);
  const need = 4;   // 4 counted swings = 3 changes of direction
  const dots = lit ? null : a.add(`<div class="dots" style="right:${w * 0.06}px;top:${h * 0.08}px">${'<i></i>'.repeat(need)}</div>`);
  const guide = lit ? a.add(`<div class="guide" style="left:${w / 2 - 27}px;top:${h * 0.42}px"></div>`)
    : a.add(`<div class="ring" style="left:${w / 2 - 90}px;top:${h * 0.42}px">${ARROW2(180)}</div>`);
  sfx('baby-cry-gentle', { gain: 0.8 });
  const success = () => {
    p.style.transform = ''; guide.remove();
    const ch = h * 0.94, cw = ch * 0.737; p.style.left = (w / 2 - cw / 2) + 'px'; p.style.top = (h - ch) + 'px'; p.style.width = cw + 'px'; p.style.height = ch + 'px';
    p.firstElementChild.src = art('18-baby-calm-teddy'); p.classList.add('pop');
    sfx('baby-coo-giggle'); a.win();
  };
  a.key(p, () => { if (!a.done) success(); }, 'Rock the baby');
  if (lit) { a.on(p, 'pointerdown', () => { a.input(); if (!a.done) success(); }); return; }
  let d = null, count = 0, cryAt = 0;
  const swing = (seg, ext) => {
    const amp = Math.abs(ext.x - seg.x), dur = ext.t - seg.t;
    if (amp >= 40 && dur >= 250) { count++; dots.children[count - 1]?.classList.add('on'); if (count >= need) { d = null; success(); } }
    else if (amp >= 40) { a.miss(p); const n = performance.now(); if (n - cryAt > 1500) { cryAt = n; sfx('baby-cry-gentle', { gain: 0.6 }); } }
  };
  a.on(a.el, 'pointerdown', (e) => {
    if (a.done) return; a.input();
    const [x] = toLocal(e, a.el);
    try { a.el.setPointerCapture(e.pointerId); } catch (x2) { /* ignore */ }
    const t = performance.now(); d = { id: e.pointerId, x0: x, dir: 0, seg: { x, t }, ext: { x, t } };
  });
  a.on(a.el, 'pointermove', (e) => {
    if (!d || e.pointerId !== d.id || a.done) return;
    const [x] = toLocal(e, a.el), t = performance.now();
    p.style.transform = `rotate(${clamp((x - d.x0) / 5, -15, 15)}deg)`;
    if (d.dir === 0) { if (Math.abs(x - d.seg.x) > 8) { d.dir = Math.sign(x - d.seg.x); d.ext = { x, t }; } return; }
    if (Math.sign(x - d.ext.x) === d.dir) d.ext = { x, t };
    else if ((d.ext.x - x) * d.dir > 14) { swing(d.seg, d.ext); if (!d) return; d.seg = d.ext; d.ext = { x, t }; d.dir = -d.dir; }
  });
  const up = (e) => { if (!d || e.pointerId !== d.id) return; const dd = d; d = null; if (!a.done) { swing(dd.seg, dd.ext); p.style.transform = ''; } };
  a.on(a.el, 'pointerup', up); a.on(a.el, 'pointercancel', up);
};

// PARENTS "shh, shh, shh": press and hold on the parent for 1.5 s while the noise meter drains to quiet
ACTS.parents = (a) => {
  const { w, h } = a, lit = a.mode === 'lit';
  a.add(`<img class="bgi soft" src="${art('25-panel-parents')}" alt="">`);
  const ph = h * 0.92, pw = ph * 0.69, px = w * 0.42 - pw / 2, py = h - ph;
  const p = a.spr('19-parent-shh', px, py, pw, ph, 'tap'); a.targets.push(p);
  const mh = h * 0.72, meter = a.add(`<div class="meter" style="left:${w * 0.8}px;top:${h * 0.12}px;height:${mh}px"><i style="height:100%"></i></div>`);
  const fill = meter.firstElementChild;
  const guide = a.add(`<div class="guide" style="left:${px + pw / 2 - 27}px;top:${py + ph * 0.45}px"></div>`);
  let level = 1, holding = null, lastShh = 0;
  const show = () => { fill.style.height = (level * 100) + '%'; };
  const success = () => { holding = null; level = 0; show(); guide.remove(); sfx('calm-chime'); a.win(); };
  a.key(p, () => { if (!a.done) { sfx('soft-shh'); success(); } }, 'Say shh');
  if (lit) {
    a.on(p, 'pointerdown', () => {
      a.input(); if (a.done || holding) return; holding = true; sfx('soft-shh');
      const t0 = performance.now();
      const step = () => { level = 1 - (performance.now() - t0) / 900; if (level <= 0) { success(); return; } show(); a.raf = requestAnimationFrame(step); };
      a.raf = requestAnimationFrame(step);
    });
    return;
  }
  const HOLD = 1500;
  const step = () => {
    const n = performance.now();
    if (holding) {
      level = 1 - (n - holding.t0) / HOLD;
      if (n - lastShh > 700) { lastShh = n; sfx('soft-shh', { gain: 0.8 }); }
      if (level <= 0) { success(); return; }
    } else if (level < 1) level = Math.min(1, level + 0.03);
    show();
    if (!a.done) a.raf = requestAnimationFrame(step);
  };
  a.on(p, 'pointerdown', (e) => {
    if (a.done) return; a.input();
    try { p.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    holding = { id: e.pointerId, t0: performance.now() - (1 - level) * HOLD }; lastShh = 0; guide.style.opacity = 0;
  });
  const up = (e) => { if (!holding || e.pointerId !== holding.id) return; holding = null; guide.style.opacity = 1; if (!a.done) a.miss(p); };
  a.on(p, 'pointerup', up); a.on(p, 'pointercancel', up);
  a.raf = requestAnimationFrame(step);
};

/* ================= SCREENS ================= */
function show(html, id, { bubbleOn = true } = {}) {
  newScope(); lastInput = performance.now();
  $('#screen').innerHTML = `<div id="${id}" class="scr-wrap">${html}</div>`;
  stage.classList.toggle('nobubble', !bubbleOn);
  bubble('', false);
  // every screen with a top bar gets the sound on/off button, so a saved "sound off" is never hidden
  const top = $('#' + id + ' .top');
  if (top && !$('[data-mute]', top)) top.insertAdjacentHTML('beforeend', muteBtn());
  for (const b of $$('#' + id + ' [data-mute]')) b.addEventListener('click', () => { setMute(!S.mute); if (!S.mute) { audioUnlock(); sfx('button-tap'); } paintMute(b); });
  return $('#' + id);
}
const MUTE_LABEL = () => (S.mute ? 'Sound is off. Tap to turn sound on' : 'Sound is on. Tap to turn sound off');
function muteBtn() { return `<button class="rb pink${S.mute ? ' off' : ''}" data-mute aria-label="${MUTE_LABEL()}" aria-pressed="${!S.mute}">${S.mute ? IC.mute : IC.sound}</button>`; }
function paintMute(b) { b.innerHTML = S.mute ? IC.mute : IC.sound; b.setAttribute('aria-label', MUTE_LABEL()); b.setAttribute('aria-pressed', String(!S.mute)); b.classList.toggle('off', S.mute); }
function homeBtn(label = 'Home') { return `<button class="rb" data-home aria-label="${esc(label)}">${IC.home}</button>`; }

// ---------- TITLE ----------
function screenTitle() {
  const exit = host.getAttribute('exit-label');
  const el = show(`
    <img class="cover" src="${art('26-town-background')}" alt="">
    ${exit ? `<button class="rb exitbtn" data-exit aria-label="${esc(exit)}">${IC.back}</button>` : ''}
    <h1 style="margin:0"><img class="logo" src="${art('29-title-lettering')}" alt="All Through The Town"></h1>
    <img class="tbus" src="${art('01-bus-closed')}" alt="">
    <button class="bigplay" data-play>${IC.play}<span>Play</span></button>`, 'title');
  bubble(S.visits > 0 ? D.lines[10]?.text : D.lines[1]?.text, false);
  if (AU.unlocked) say(S.visits > 0 ? 10 : 1);
  $('[data-exit]', el)?.addEventListener('click', () => { stopAllSound(); host.dispatchEvent(new CustomEvent('game-exit', { bubbles: true, composed: true })); });
  $('[data-play]', el).addEventListener('click', async () => {
    audioUnlock(); sfx('button-tap');
    const first = S.visits === 0; S.visits++; save();
    const sc = SC; $('.tbus', el).classList.add('go'); $('[data-play]', el).disabled = true;
    preloadLines([2, 3, 4, 5, 6]);
    await say(first ? 1 : 10);
    if (sc.alive) screenSelect();
  });
}

// ---------- LEVEL SELECT ----------
function screenSelect({ silent = false } = {}) {
  const st = P().stars, open = piecesOpen();
  const nextN = D.levels.find((L) => unlocked(L.n) && !st[L.n])?.n;
  const tiles = D.levels.map((L) => {
    const lk = !unlocked(L.n), s = st[L.n] || 0;
    const pic = L.n === 5 ? `<img src="${art('26-town-background')}" alt=""><img src="${art('01-bus-closed')}" alt="" style="position:absolute;left:12px;bottom:6px;width:120px;height:auto">` : `<img src="${art(L.tile)}" alt="">`;
    return `<button class="tile ${lk ? 'locked' : ''} ${L.n === nextN ? 'next' : ''}" data-lv="${L.n}" style="--c:${L.color};--d:${L.deep}" aria-label="Level ${L.n}, ${esc(L.name)}${lk ? ', locked' : `, ${s} stars`}">
      <div class="pic">${pic}<div class="num">${L.n}</div>${lk ? `<div class="lk"><span>${IC.lock}</span></div>` : ''}</div>
      <div class="nm">${esc(L.name)}</div>
      ${lk ? '' : s ? starsHtml(s) : `<span class="go">Play!</span>`}
    </button>`;
  }).join('');
  const el = show(`<div class="scr">
    <div class="top">${homeBtn('Back to the title')}
      <div class="ttl"><h1 style="margin:0;line-height:0"><img src="${art('29-title-lettering')}" alt="All Through The Town" style="height:82px;width:auto"></h1></div>
      <div class="mode" role="group" aria-label="Game mode">
        <button data-mode="lit" aria-pressed="${S.mode === 'lit'}">Littles</button>
        <button data-mode="std" aria-pressed="${S.mode === 'std'}">Standard</button>
      </div>
      ${muteBtn()}
    </div>
    <div class="hero"><img class="bg" src="${art('26-town-background')}" alt=""><img class="hbus" src="${art('01-bus-closed')}" alt="The Tots Mots bus"></div>
    <div class="road"><div class="strip"><i></i></div><div class="tiles">${tiles}
      <button class="tile garage" data-garage aria-label="Bus Garage, ${open.length} of ${D.pieces.length} pieces">
        <div class="pic"><img data-gpic src="${url('garage/coloring-bus.png')}" alt=""></div>
        <div class="nm">Bus Garage</div><div class="sm">${open.length} of ${D.pieces.length} pieces</div>
        <div class="bar"><i style="width:${Math.round(100 * open.length / D.pieces.length)}%"></i></div>
      </button></div></div>
  </div>`, 'select');
  bubble(D.lines[2]?.text, false);
  if (!silent) say(2);
  if (Object.keys(P().paint).length) paintedBus().then((pb) => { if (!pb || !el.isConnected) return; $('.hbus', el).src = pb.bus; $('[data-gpic]', el).src = pb.bus; }).catch(() => {});
  $('[data-home]', el).addEventListener('click', () => { sfx('button-tap'); screenTitle(); });
  for (const b of $$('[data-mode]', el)) b.addEventListener('click', () => {
    const m = b.dataset.mode; sfx('button-tap'); if (m === S.mode) { say(m === 'lit' ? 3 : 4); return; }
    S.mode = m; save(); screenSelect({ silent: true }); say(m === 'lit' ? 3 : 4);
  });
  for (const b of $$('[data-lv]', el)) b.addEventListener('click', () => {
    const n = +b.dataset.lv; audioUnlock();
    if (!unlocked(n)) { wiggle(b); say(5); return; }
    sfx('button-tap'); startLevel(n);
  });
  $('[data-garage]', el).addEventListener('click', async () => { audioUnlock(); sfx('button-tap'); const sc = SC; await say(6); if (sc.alive) screenGarage(); });
}

// ---------- LEVELS: shared ----------
let painted = false;   // Level 5 uses the painted bus (opened from the Garage's "Drive my bus!")
// call from a tap: loads and primes the level's song inside the gesture (iOS), then opens the level
function startLevel(n, { pre = [], usePainted = false } = {}) {
  const L = D.levels.find((x) => x.n === n); if (!L) return;
  audioUnlock(); painted = usePainted;
  songStop(); songLoad(L.take); songPrime();
  const common = [7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 84, 85, 86, 87, 88, 89, ...D.pieces.map((p) => p.line).filter(Boolean)];
  preloadLines([L.intro.std, L.intro.lit, ...common, ...pre]);
  preloadSfx(['correct-chime', 'gentle-try-again', 'card-pickup', 'card-drop', 'card-flip', 'star-collect', 'level-complete-fanfare', 'unlock-jingle', 'unlock-sparkle', 'button-tap',
    'wheel-spin', 'door-open', 'footsteps-shuffle', 'seat-plop', 'baby-cry-gentle', 'baby-coo-giggle', 'soft-shh', 'calm-chime',
    ...(L.kind === 'route' ? ['key-turn', 'engine-start', 'engine-idle-loop', 'driving-loop', 'brakes', 'bus-stop-arrival-chime', 'door-close'] : [])]);
  const verseLines = []; for (const v of Object.keys(VERSE)) for (const k of ['name', 'thats', 'find', 'doStd', 'doLit', 'done']) verseLines.push(line(k, v));
  preloadLines(verseLines);
  const run = { makeItGo: levelMakeItGo, findIt: levelFindIt, order: levelOrder, remember: levelOrder, route: levelRoute }[L.kind];
  run(L, pre);
}
function levelTop(L, sub, right = '') {
  return `<div class="top">${homeBtn('Back to bus stops')}
    <div class="ttl"><div class="h f"><span style="color:${L.deep}">Level ${L.n}</span> · ${esc(L.name)}</div><div class="s">${esc(sub)}</div></div>${right}</div>`;
}
function bindHome(el, then = () => screenSelect({ silent: true })) {
  $('[data-home]', el).addEventListener('click', () => { sfx('button-tap'); stopAllSound(); painted = false; then(); say(7); });
}
const modeName = () => (S.mode === 'lit' ? 'Littles' : 'Standard');
const missStars = (m) => (m === 0 ? 3 : m <= 2 ? 2 : 1);
// Littles: 5 s with no input lights the hint glow and plays line 018 (once per prompt). Standard: after 2 misses.
function hinter(onHint) {
  const sc = SC, lit = S.mode === 'lit'; let t = 0, used = false, misses = 0, armed = false;
  const fire = () => { if (!sc.alive || used) return; used = true; onHint(); };
  const arm = () => { clearTimeout(t); if (lit && armed && !used) t = setTimeout(() => { if (!speaking()) { fire(); say(18); } else arm(); }, 5000); };
  sc.cleanup.push(() => clearTimeout(t));
  return {
    start() { armed = true; used = false; misses = 0; arm(); },
    stop() { armed = false; clearTimeout(t); },
    input() { arm(); },
    miss() { misses++; if (!lit && misses >= 2 && !used) { fire(); return true; } return false; },
    get misses() { return misses; },
  };
}

// ---------- LEVEL 1 · Make It Go ----------
async function levelMakeItGo(L, pre = []) {
  const lit = S.mode === 'lit', take = L.take;
  const stops = L.stops.map((s) => ({ ...s, sec: sec(take, s.section), state: 'todo' }));
  const chips = stops.map((s, i) => s.chorus ? `<div class="chip ch" data-chip="${i}">chorus</div>` : `<div class="chip" data-chip="${i}"><img src="${art(VERSE[s.verse].panel)}" alt="${esc(VERSE[s.verse].label)}"></div>`).join('');
  const el = show(`<div class="scr" style="background:${L.bg}">
    ${levelTop(L, `${modeName()} · wheels and doors · no timer`, `<div class="strip1" aria-label="Stops">${chips}</div><button class="rb pink" data-again aria-label="Hear the song again">${IC.note}</button>`)}
    <div style="flex:1;display:flex;gap:28px;align-items:center;justify-content:center;min-height:0">
      <div class="card" data-card style="--c:${L.color};width:790px;height:456px;border-width:8px;flex:none"><img data-cimg src="${art(VERSE[stops[0].verse].panel)}" alt=""></div>
      <div style="width:220px;display:flex;flex-direction:column;gap:14px">
        <div style="background:#fff;border-radius:24px;padding:18px;border:4px solid ${L.color};display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
          <div data-gicon style="width:72px;height:72px;color:${L.deep}"></div>
          <div class="f" data-gtxt style="font-weight:600;font-size:22px;line-height:1.15">Listen…</div></div>
        <div style="background:#fff;border-radius:24px;padding:14px 16px;display:flex;align-items:center;gap:14px;--d:${L.deep}" aria-hidden="true"><div class="eq stop" data-eq1><i></i><i></i><i></i><i></i></div><span class="f" style="font-weight:600;font-size:20px;color:${L.deep}">Music</span></div>
        <div style="background:#fff;border-radius:24px;padding:14px 16px;font-weight:800;font-size:16px" data-count>Stop 1 of ${stops.length}</div>
      </div></div></div>`, 'l1');
  bindHome(el);
  const sc = SC, card = $('[data-card]', el), cimg = $('[data-cimg]', el);
  const gtxt = $('[data-gtxt]', el), gicon = $('[data-gicon]', el);
  const GUIDE = {
    wheels: [lit ? 'Tap the wheel' : 'Swipe round and round', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-3-6.2"/><path d="M17 2v4h4"/></svg>'],
    doors: [lit ? 'Tap the doors' : 'Pull the doors apart', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12H3m0 0l3-3m-3 3l3 3M14 12h7m0 0l-3-3m3 3l-3 3"/></svg>'],
  };
  // A stop goes todo -> now (the song loops its part until the first action) -> play (free play: the action re-arms
  // until that part of the song ends, nothing scored) -> done. Then the song jumps to LEAD seconds before the next stop,
  // skipping the parts with nothing to do.
  const LEAD = 2;
  let cur = 0, act = null, plays = 0;
  const help = hinter(() => act?.hint());
  const chipEl = (i) => $(`[data-chip="${i}"]`, el);
  function activate(i) {
    const s = stops[i]; s.state = 'now';
    chipEl(i).classList.add('now'); card.classList.add('glow'); cimg.classList.add('dim');
    gtxt.textContent = GUIDE[s.verse][0]; gicon.innerHTML = GUIDE[s.verse][1];
    $('[data-count]', el).textContent = `Stop ${i + 1} of ${stops.length}`;
    bubbleSide(`${s.chorus ? 'Chorus' : VERSE[s.verse].label + ' verse'} · ${fmt(s.sec.start)}–${fmt(s.sec.end)}`);
    act?.destroy();
    act = makeAction(card, s.verse, {
      onInput: () => help.input(),
      onMiss: () => { if (help.miss()) say(18); },
      onDone: () => firstDone(i),
    });
    help.start();
    say(s.chorus ? 57 : line(lit ? 'doLit' : 'doStd', s.verse));
  }
  function firstDone(i) {
    const s = stops[i]; s.state = 'play'; help.stop(); plays = 0;
    chipEl(i).classList.remove('now'); chipEl(i).classList.add('done');
    say(line('done', s.verse));
    gtxt.textContent = 'Keep going!';
    rearm(i, s.verse === 'wheels' ? 1500 : 1100);
  }
  // free play: a fresh action of the same kind after each success, for as long as this part of the song lasts
  function rearm(i, ms) {
    const mine = act;
    later(ms, () => {
      if (act !== mine || stops[i].state !== 'play') return;
      act.destroy();
      const s = stops[i];
      if (s.verse === 'doors') sfx('door-close');
      act = makeAction(card, s.verse, {
        onDone: () => { plays++; if (plays % 3 === 0 && !speaking()) say(line('done', s.verse)); rearm(i, s.verse === 'wheels' ? 1400 : 1000); },
      });
    });
  }
  function finishStop(i) {
    const s = stops[i]; s.state = 'done';
    act?.destroy(); act = null; card.classList.remove('glow'); cimg.classList.remove('dim');
    cur = i + 1;
    if (cur >= stops.length) { songPause(1.2); later(900, () => { if (sc.alive) screenWin(L, 3); }); return; }
    const next = stops[cur];
    cimg.src = art(VERSE[next.verse].panel); gtxt.textContent = 'Listen…'; gicon.innerHTML = '';
    const to = next.sec.start - LEAD;
    if (to > songTime() + 0.5) songSeek(to);   // skip the part of the song with nothing to do
  }
  $('[data-again]', el).addEventListener('click', () => {
    sfx('button-tap'); const s = stops[Math.min(cur, stops.length - 1)];
    const live = s.state === 'now' || s.state === 'play';
    say(8); songPlay(live ? s.sec.start : Math.max(0, s.sec.start - LEAD));
  });
  const eq1 = $('[data-eq1]', el);
  sc.tick = () => {
    eq1.classList.toggle('stop', !SONG.playing);
    const t = songTime(), s = stops[cur]; if (!s) return;
    if (s.state === 'todo' && t >= s.sec.start - 0.1 && SONG.playing) activate(cur);
    else if (s.state === 'now' && t >= s.sec.end - 0.08) songSeek(s.sec.start);   // the music waits: loop the part
    else if (s.state === 'play' && t >= s.sec.end - 0.08) finishStop(cur);
  };
  sc.listening = true;
  await say(...pre, L.intro[S.mode]);
  if (!sc.alive) return;
  sc.listening = false;
  songPlay(Math.max(0, stops[0].sec.start - LEAD));   // the song's instrumental opening is skipped
}
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ---------- LEVEL 2 · Find It ----------
async function levelFindIt(L, pre = []) {
  const lit = S.mode === 'lit', take = L.take, n = L.cards[S.mode];
  const rounds = shuffle(L.verses).slice(0, L.rounds);
  const el = show(`<div class="scr" style="background:${L.bg};--d:${L.deep};--l:#E9DDFB">
    ${levelTop(L, `${modeName()} · ${rounds.length} rounds · no timer`, `<button class="pill" data-again>${IC.note}Hear it again</button>`)}
    <div style="display:flex;align-items:center;justify-content:space-between;background:#fff;border-radius:26px;padding:14px 24px;flex:none">
      <div class="listen"><div class="eq stop" data-eq><i></i><i></i><i></i><i></i></div><span data-lt>Listen…</span></div>
      <div data-rounds style="display:flex;gap:10px">${rounds.map((_, i) => `<span data-rd="${i}" style="width:22px;height:22px;border-radius:50%;border:4px solid ${L.deep};display:block"></span>`).join('')}</div>
    </div>
    <div class="tray" data-tray style="gap:${lit ? 40 : 22}px"></div></div>`, 'l2');
  bindHome(el);
  const sc = SC, tray = $('[data-tray]', el), eq = $('[data-eq]', el), lt = $('[data-lt]', el);
  let r = 0, total = 0, inRound = 0, target = null, accepting = false, playing = null;
  const help = hinter(() => $(`[data-v="${target}"]`, tray)?.classList.add('glow'));
  function playVerse() {
    const s = sec(take, D.verseSections[target]); playing = s;
    eq.classList.remove('stop'); lt.textContent = 'Listen…'; sc.listening = true;
    songPlay(s.start);
  }
  function round() {
    target = rounds[r]; inRound = 0; accepting = true;
    const others = rounds.filter((v) => v !== target);
    const set = lit ? shuffle([target, others[(Math.random() * others.length) | 0]]) : shuffle(L.verses).slice(0, n);
    if (!set.includes(target)) set[0] = target;
    const cw = lit ? 440 : 256, ch = lit ? 300 : 200;
    tray.innerHTML = set.map((v) => `<button class="card btn" data-v="${v}" style="--c:${VERSE[v].color};width:${cw}px;height:${ch}px;flex:none" aria-label="${esc(VERSE[v].label)}"><img src="${art(VERSE[v].panel)}" alt=""></button>`).join('');
    for (const b of $$('[data-v]', tray)) b.addEventListener('click', () => pick(b));
    $(`[data-rd="${r}"]`, el).style.background = L.color;
    playVerse(); help.start();
  }
  async function pick(b) {
    if (!accepting) return; help.input();
    const v = b.dataset.v;
    if (v === target) {
      accepting = false; help.stop(); songPause(0.3); playing = null; eq.classList.add('stop'); sc.listening = false;
      b.classList.remove('glow'); b.classList.add('ok', 'pop'); sfx('correct-chime');
      $(`[data-rd="${r}"]`, el).style.background = L.deep;
      await say(line('name', v), praise()); if (!sc.alive) return;
      r++;
      if (r >= rounds.length) { screenWin(L, missStars(total)); return; }
      round();
      return;
    }
    total++; inRound++; wiggle(b);
    if (lit) { say(line('thats', v), line('find', target)); return; }
    sfx('gentle-try-again');
    const hint = help.miss();
    say(inRound >= 2 ? 17 : 16, ...(hint ? [18] : []));
  }
  $('[data-again]', el).addEventListener('click', async () => { if (!target || !accepting) return; sfx('button-tap'); help.input(); songPause(0.2); await say(8); if (sc.alive && accepting) playVerse(); });
  sc.tick = () => {
    if (!playing || !SONG.playing) return;
    if (songTime() >= (FAST ? playing.start + 3 : playing.end)) { playing = null; songPause(0.5); eq.classList.add('stop'); lt.textContent = 'Which one?'; sc.listening = false; say(62); }
  };
  await say(...pre, L.intro[S.mode]);
  if (!sc.alive) return;
  preloadLines([62]);
  round();
}

// ---------- LEVELS 3 and 4 · Bus Ride Order / Remember the Ride ----------
// Slots across the top, picture tray below. Standard drags a card into a slot (a wrong slot slides it back);
// Littles taps a card and it goes to the next slot. Level 4 Standard: the six cards show once while the song plays
// them, then flip face down; a tap on a face-down slot peeks for 1 s and costs a star.
async function levelOrder(L, pre = []) {
  const lit = S.mode === 'lit', take = L.take, cfg = L[S.mode], n = cfg.slots.length, remember = L.kind === 'remember';
  const hideMode = remember && cfg.hide;
  const sw = n > 4 ? 172 : lit ? 250 : 255, sh = n > 4 ? 140 : 190, cw = n > 4 ? 160 : 230, ch = n > 4 ? 112 : 158;
  const slots = cfg.slots.map((v, i) => ({ v, i, filled: i < (cfg.prefilled || 0) }));
  const el = show(`<div class="scr" style="background:${L.bg};--d:${L.deep};--l:${L.bg}">
    ${levelTop(L, `${modeName()} · ${n} pictures · no timer`, `<button class="pill" data-again>${IC.note}Hear it again</button>`)}
    <div data-slots style="display:flex;gap:16px;justify-content:center;flex:none">${slots.map((s) => `<div class="slot" data-s="${s.i}" style="--c:${VERSE[s.v].color};width:${sw}px;height:${sh}px"><div class="no">${s.i + 1}</div></div>`).join('')}</div>
    <div class="tray" data-tray>
      <div class="listen" data-listen><div class="eq" data-eq><i></i><i></i><i></i><i></i></div><span data-lt>Listen…</span></div>
    </div></div>`, 'l34');
  bindHome(el);
  const sc = SC, tray = $('[data-tray]', el), listenEl = $('[data-listen]', el);
  const slotEl = (i) => $(`[data-s="${i}"]`, el);
  let misses = 0, inRow = 0, peeks = 0, phase = 'listen', busy = false;
  const nextSlot = () => slots.find((s) => !s.filled);
  const help = hinter(() => { const s = nextSlot(); if (s) $(`[data-v="${s.v}"]`, tray)?.classList.add('glow'); });
  function fillSlot(s, { quiet = false } = {}) {
    s.filled = true; const e = slotEl(s.i);
    e.className = 'slot filled pop'; e.innerHTML = `<img src="${art(VERSE[s.v].panel)}" alt="${esc(VERSE[s.v].label)}"><div class="badge">${s.i + 1}</div>`;
    if (!quiet) sfx('card-drop');
  }
  for (const s of slots) if (s.filled) fillSlot(s, { quiet: true });
  function markNow() { for (const s of slots) slotEl(s.i).classList.toggle('now', !s.filled && s === nextSlot() && !hideMode); }
  function promptLine() { const s = nextSlot(); if (!s) return null; const k = slots.indexOf(s); return k === 0 ? 65 : k === n - 1 ? 67 : 66; }
  // listening part: the song from the start through the last verse this mode uses
  const until = sec(take, D.verseSections[slots[n - 1].v]);
  const shown = new Set();
  function makeCards() {   // the pictures to place, shown dimmed while the song plays
    if ($$('[data-v]', tray).length) return;
    const cards = shuffle(slots.filter((s) => !s.filled).map((s) => s.v));
    for (const v of cards) tray.insertAdjacentHTML('beforeend', `<button class="card btn" data-v="${v}" style="--c:${VERSE[v].color};width:${cw}px;height:${ch}px;flex:none" aria-label="${esc(VERSE[v].label)}"><img src="${art(VERSE[v].panel)}" alt=""></button>`);
    for (const c of $$('[data-v]', tray)) bindCard(c);
  }
  function listen() {
    if (L.playAlong) { if (phase === 'listen') startAlong(); else { songPlay(0); help.start(); } return; }
    if (SONG.missing) { if (phase === 'listen') afterListen(); return; }   // no song to listen to: go straight to building
    phase = 'listen'; sc.listening = true; listenEl.style.display = ''; $('[data-eq]', el).classList.remove('stop');
    if (hideMode) for (const c of $$('[data-v]', tray)) c.remove();
    else { makeCards(); for (const c of $$('[data-v]', tray)) c.classList.add('wait'); }
    if (hideMode) for (const s of slots) { s.filled = false; shown.delete(s.i); const e = slotEl(s.i); e.className = 'slot'; e.innerHTML = `<div class="no">${s.i + 1}</div>`; }
    songPlay(FAST ? Math.max(0, sec(take, D.verseSections[slots[0].v]).start - 1) : 0);
  }
  async function startAlong() {
    songPlay(0);
    if (hideMode) {
      for (const s of slots) { fillSlot(s, { quiet: true }); shown.add(s.i); }
      await wait((cfg.showSeconds || 4) * 1000); if (!sc.alive) return;
    }
    afterListen();
  }
  sc.tick = () => {
    if (L.playAlong || phase !== 'listen' || !SONG.playing) return;
    const t = songTime();
    if (hideMode) for (const s of slots) {   // Level 4 Standard: each card shows in its slot as its verse plays
      const vs = sec(take, D.verseSections[s.v]);
      if (!shown.has(s.i) && t >= vs.start) { shown.add(s.i); fillSlot(s, { quiet: true }); slotEl(s.i).classList.add('glow'); later(1800, () => slotEl(s.i)?.classList.remove('glow')); }
    }
    const fastEnd = FAST && t >= sec(take, D.verseSections[slots[0].v]).start + 6;
    if (t >= until.end || fastEnd) { songPause(0.8); afterListen(); }
  };
  async function afterListen() {
    phase = 'build'; sc.listening = false; $('[data-eq]', el).classList.add('stop'); listenEl.style.display = 'none';
    if (hideMode) {
      for (const s of slots) { s.filled = false; const e = slotEl(s.i); e.className = 'slot hidden flip'; e.innerHTML = `<div class="badge">${s.i + 1}</div>`; e.setAttribute('aria-label', `Card ${s.i + 1}, hidden. Tap to peek.`); }
      sfx('card-flip');
    }
    makeCards(); for (const c of $$('[data-v]', tray)) c.classList.remove('wait');
    markNow(); help.start();
    if (hideMode) await say(70); else if (sc.alive) await wait(200);
    if (sc.alive && nextSlot()) say(promptLine());
  }
  async function placed(s, card) {
    card.remove(); fillSlot(s); inRow = 0; help.input();
    markNow();
    if (!nextSlot()) {
      phase = 'done'; help.stop(); sfx('correct-chime');
      await say(NUMBER[s.i], praise()); if (!sc.alive) return;
      const stars = remember && hideMode ? Math.max(1, missStars(misses) - peeks) : missStars(misses);
      screenWin(L, stars); return;
    }
    help.start();
    await say(NUMBER[s.i]); if (sc.alive && phase === 'build') say(promptLine());
  }
  function wrong(card, s) {
    misses++; inRow++; wiggle(card); help.input();
    if (lit) { say(line('thats', card.dataset.v), line('find', s.v)); return; }
    sfx('gentle-try-again');
    const hint = help.miss();
    say(inRow >= 2 ? 17 : 16, ...(hint ? [18] : []));
  }
  function bindCard(c) {
    const v = c.dataset.v;
    if (cfg.input === 'tap') {
      c.addEventListener('click', () => { if (phase !== 'build' || busy) return; const s = nextSlot(); if (!s) return; if (s.v === v) placed(s, c); else wrong(c, s); });
      return;
    }
    c.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && phase === 'build') { e.preventDefault(); const s = nextSlot(); if (s && s.v === v) placed(s, c); else if (s) wrong(c, s); } });
    c.addEventListener('pointerdown', (e) => {
      if (phase !== 'build') return; e.preventDefault(); help.input();
      const r0 = c.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const ghost = c.cloneNode(true); ghost.classList.add('drag'); ghost.classList.remove('glow');
      ghost.style.width = c.offsetWidth + 'px'; ghost.style.height = c.offsetHeight + 'px';
      const ox = (e.clientX - r0.left) / scale, oy = (e.clientY - r0.top) / scale;
      const place = (ev) => { ghost.style.left = ((ev.clientX - sr.left) / scale - ox) + 'px'; ghost.style.top = ((ev.clientY - sr.top) / scale - oy) + 'px'; };
      place(e); stage.appendChild(ghost); c.style.visibility = 'hidden'; sfx('card-pickup');
      try { c.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      const under = (ev) => slots.find((s) => { const b = slotEl(s.i).getBoundingClientRect(); return ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top - 30 && ev.clientY <= b.bottom + 30; });
      const mv = (ev) => { place(ev); for (const s of slots) slotEl(s.i).classList.toggle('hot', !s.filled && s === under(ev)); };
      const up = (ev) => {
        c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
        for (const s of slots) slotEl(s.i).classList.remove('hot');
        const s = under(ev);
        if (s && !s.filled && s.v === v) { ghost.remove(); placed(s, c); return; }
        // slide back home
        ghost.style.transition = 'left .35s ease, top .35s ease, transform .35s'; ghost.style.left = ((r0.left - sr.left) / scale) + 'px'; ghost.style.top = ((r0.top - sr.top) / scale) + 'px'; ghost.style.transform = 'none';
        setTimeout(() => { ghost.remove(); c.style.visibility = ''; }, 360);
        if (s && !s.filled) wrong(c, s);
      };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
  }
  if (hideMode) for (const s of slots) slotEl(s.i).addEventListener('click', () => {   // peek: 1 s, costs a star
    if (phase !== 'build' || s.filled || busy) return; const e = slotEl(s.i); if (!e.classList.contains('hidden')) return;
    busy = true; peeks++; help.input(); sfx('card-flip');
    e.className = 'slot filled flip'; e.innerHTML = `<img src="${art(VERSE[s.v].panel)}" alt=""><div class="badge">${s.i + 1}</div>`;
    setTimeout(() => { busy = false; if (!s.filled && e.isConnected) { sfx('card-flip', { gain: 0.6 }); e.className = 'slot hidden flip'; e.innerHTML = `<div class="badge">${s.i + 1}</div>`; } }, (cfg.peekSeconds || 1) * 1000);
  });
  $('[data-again]', el).addEventListener('click', async () => { if (phase === 'done') return; sfx('button-tap'); help.stop(); songPause(0.2); await say(8); if (sc.alive) listen(); });
  await say(...pre, L.intro[S.mode]);
  if (!sc.alive) return;
  preloadLines([65, 66, 67, 70, ...NUMBER]);
  listen();
}

// ---------- LEVEL 5 · Drive the Route ----------
// The whole song in order. Choruses: the bus drives. Verses: the bus stops and that verse's action must be done
// before the section ends (Standard), or the song waits at the end of the verse (Littles).
async function levelRoute(L, pre = []) {
  const lit = S.mode === 'lit', take = L.take, secs = sections(take), dur = songDuration(take);
  const verseOf = Object.fromEntries(Object.entries(D.verseSections).map(([v, s]) => [s, v]));
  const ORDER = Object.keys(D.verseSections);
  const stops = ORDER.map((v) => ({ v, sec: sec(take, D.verseSections[v]), state: 'todo' }));
  const pb = painted ? await paintedBus().catch(() => null) : null;
  const busImg = pb ? pb.bus : art('01-bus-closed');
  const el = show(`<div class="scr" style="background:${L.bg};gap:14px">
    <div class="route">
      <div class="top" style="min-height:58px">${homeBtn('Back to bus stops').replace('class="rb"', 'class="rb" style="border-color:#FFB74D"')}
        <div class="ttl"><div class="h f" style="font-size:30px"><span style="color:${L.deep}">Level 5</span> · ${esc(L.name)}</div><div class="s">${modeName()} · ${lit ? 'the bus waits at every stop' : 'the song is the clock'}</div></div>
        <div style="display:flex;align-items:center;gap:8px;background:#FFF8E1;border-radius:999px;padding:8px 18px" aria-live="polite"><span class="stars"><svg viewBox="0 0 24 24" style="width:28px;height:28px"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg></span><span class="f" data-score style="font-weight:700;font-size:24px">0</span></div>
      </div>
      <div class="rstops"><div class="ln"><i data-rfill style="width:0"></i></div><div class="row">
        ${stops.map((s, i) => `<div class="rs" data-rs="${i}" aria-label="Stop ${i + 1}, ${esc(VERSE[s.v].label)}"><img src="${art(VERSE[s.v].panel)}" alt=""></div>`).join('')}
        <div class="rs" data-flag aria-label="Finish">${IC.flag}</div></div></div>
    </div>
    <div class="scene" data-scene>
      <div class="town" data-town style="background-image:url('${art('26-town-strip')}')"></div>
      ${['07-kid1-standing', '08-kid2-standing', '09-kid3-standing', '10-kid4-standing'].map((k, i) => `<div class="walker tap" data-walk style="left:${640 + i * 112}px;opacity:0;pointer-events:none"><img src="${art(k)}" alt=""></div>`).join('')}
      <div class="bus5" data-bus><img class="b" src="${busImg}" alt="The bus"></div>
      <button class="keybtn" data-key aria-label="Turn the key" style="display:none">${IC.key}</button>
      <div class="actcard off" data-card><div class="hd"><b class="f">Bus stop!</b><svg class="clock" viewBox="0 0 52 52" data-clock><circle cx="26" cy="26" r="21" fill="none" stroke="#FFE082" stroke-width="8"/><circle cx="26" cy="26" r="21" fill="none" stroke="#E65100" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="0" transform="rotate(-90 26 26)" data-arc/></svg></div><div class="box" data-box></div></div>
      <div class="prog"><div class="ic">${IC.note}</div><div class="tr"><i data-pfill></i></div><div class="tm" data-tm>0:00 / ${fmt(dur)}</div></div>
    </div></div>`, 'l5');
  bindHome(el);
  const sc = SC, scene = $('[data-scene]', el), bus = $('[data-bus]', el), card = $('[data-card]', el), box = $('[data-box]', el), town = $('[data-town]', el);
  if (lit) $('[data-clock]', el).style.display = 'none';
  // wheels that spin while the bus drives: Arthur's wheel over the drawn ones, or the painted bus's own wheels
  const WH = pb ? pb.wheelPos : [[0.204, 0.855], [0.835, 0.855]], WR = pb ? pb.wheelR : 0.083;
  const bw = 540, bh = pb ? bw * 887 / 1774 : bw * 834 / 1766;
  WH.forEach(([x, y], i) => bus.insertAdjacentHTML('beforeend', `<img class="wh" src="${pb ? pb.wheels[i] : art('03-wheel')}" alt="" style="left:${x * bw - WR * bw}px;top:${y * bh - WR * bw}px;width:${2 * WR * bw}px;height:${2 * WR * bw}px">`));
  let idx = -1, score = 0, keyOn = false, driving = false, waitLit = false, act = null, stopNow = null, ended = false, townX = 0, lastT = performance.now();
  let engine = null; const warned = new Set();
  const help = hinter(() => act?.hint());
  function setDriving(on) {
    driving = on; bus.classList.toggle('drive', on);
    engine?.stop(0.3); engine = keyOn ? loop(on ? 'driving-loop' : 'engine-idle-loop', on ? 0.45 : 0.35) : null;
  }
  function turnKey() {
    if (keyOn) return; keyOn = true; const k = $('[data-key]', el); k.classList.add('turn');
    sfx('key-turn'); later(350, () => { sfx('engine-start'); later(1700, () => { if (!driving) setDriving(false); }); });
    later(900, () => { k.style.display = 'none'; });
  }
  $('[data-key]', el).addEventListener('click', () => { help.input(); turnKey(); });
  for (const w of $$('[data-walk]', el)) w.addEventListener('pointerdown', () => { w.classList.remove('wave'); void w.offsetWidth; w.classList.add('wave'); sfx('button-tap', { gain: 0.6 }); });
  const rs = (i) => $(`[data-rs="${i}"]`, el);
  function enter(s) {
    const v = verseOf[s.name];
    if (v) { arrive(stops.find((x) => x.v === v)); return; }
    const kind = L.sections[s.name];
    if (kind === 'key') { if (!keyOn) { $('[data-key]', el).style.display = ''; sayNext(55); } }
    else if (kind === 'ready') { $('[data-key]', el).style.display = 'none'; if (!keyOn) turnKey(); sayNext(56); }
    else if (kind === 'drive') { $('[data-key]', el).style.display = 'none'; if (!keyOn) turnKey(); setDriving(true); sayNext(57); }
    else if (kind === 'free') { setDriving(false); walkers(true); sayNext(58); }
    else if (kind === 'finish') { setDriving(true); sayNext(59); }
  }
  function leave(s) {
    if (!s) return;
    if (L.sections[s.name] === 'free') walkers(false);
    const v = verseOf[s.name]; if (!v) return;
    const st = stops.find((x) => x.v === v);
    if (st.state === 'now' && !lit) {          // missed: the bus drives on
      st.state = 'miss'; rs(stops.indexOf(st)).className = 'rs miss'; closeCard(); say(82);
      setDriving(true); later(1500, () => { if (!stops.some((x) => x.state === 'now') && L.sections[secs[idx]?.name] !== 'drive') setDriving(false); });
    }
  }
  function walkers(on) { for (const w of $$('[data-walk]', el)) { w.style.opacity = on ? 1 : 0; w.style.pointerEvents = on ? 'auto' : 'none'; } }
  function arrive(st) {
    stopNow = st; st.state = 'now'; setDriving(false); walkers(false);
    sfx('brakes'); later(300, () => sfx('bus-stop-arrival-chime', { gain: 0.8 }));
    if (!pb) $('.b', bus).src = art('02-bus-open');
    for (const w of $$('.wh', bus)) w.style.opacity = 0;
    const i = stops.indexOf(st); rs(i).className = 'rs now';
    card.style.setProperty('--c', VERSE[st.v].color); card.classList.remove('off');
    act?.destroy();
    act = makeAction(box, st.v, { onInput: () => help.input(), onMiss: () => { if (help.miss()) say(18); }, onDone: () => stopDone(st) });
    help.start();
    say(79, line(lit ? 'doLit' : 'doStd', st.v));
  }
  function closeCard() {
    help.stop(); card.classList.add('off'); const a = act; act = null; setTimeout(() => a?.destroy(), 450);
    if (!pb) { $('.b', bus).src = art('01-bus-closed'); sfx('door-close', { gain: 0.6 }); }
    for (const w of $$('.wh', bus)) w.style.opacity = 1;
  }
  function stopDone(st) {
    st.state = 'done'; help.stop(); const i = stops.indexOf(st); rs(i).className = 'rs done';
    if (!lit) { score++; $('[data-score]', el).textContent = score; token(rs(i)); sfx('star-collect'); say(line('done', st.v), 81); }
    else say(line('done', st.v));
    later(1600, () => { if (stopNow === st) { closeCard(); stopNow = null; } });
    if (waitLit) { waitLit = false; later(1200, () => songPlay()); }
  }
  function token(target) {
    const sr = stage.getBoundingClientRect(), cr = card.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const t = document.createElement('div'); t.className = 'token'; t.innerHTML = IC.star.replace('<svg', '<svg width="70" height="70"');
    t.style.left = ((cr.left + cr.width / 2 - sr.left) / scale - 35) + 'px'; t.style.top = ((cr.top + cr.height / 2 - sr.top) / scale - 35) + 'px';
    stage.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => { t.style.left = ((tr.left + tr.width / 2 - sr.left) / scale - 35) + 'px'; t.style.top = ((tr.top + tr.height / 2 - sr.top) / scale - 35) + 'px'; t.style.transform = 'scale(.4)'; }));
    setTimeout(() => t.remove(), 900);
  }
  async function finish() {
    if (ended) return; ended = true; help.stop();
    $('[data-flag]', el).className = 'rs done';
    bus.style.transition = 'transform 2.4s cubic-bezier(.5,0,.8,.5)'; bus.style.transform = 'translateX(1200px)'; setDriving(true);
    await say(83); if (!sc.alive) return;
    songPause(1); setDriving(false); engine?.stop(0.5);
    const stars = lit ? 3 : score >= 6 ? 3 : score >= 4 ? 2 : 1;
    screenWin(L, stars, { painted: !!pb });
  }
  sc.tick = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    if (driving) { townX -= 240 * dt; town.style.backgroundPositionX = townX + 'px'; }
    if (ended) return;
    const t = songTime();
    $('[data-pfill]', el).style.width = Math.min(100, 100 * t / dur) + '%';
    $('[data-tm]', el).textContent = `${fmt(Math.min(t, dur))} / ${fmt(dur)}`;
    const done = stops.filter((x) => x.state !== 'todo' && x.state !== 'now').length;
    $('[data-rfill]', el).style.width = (100 * Math.min(done, 6) / 6.2) + '%';
    if (!SONG.playing && !waitLit) return;
    // which section are we in
    let i = secs.findIndex((s) => t >= s.start && t < s.end); if (i < 0) i = t >= secs[secs.length - 1].end ? secs.length - 1 : 0;
    if (i !== idx) { const prev = secs[idx]; idx = i; leave(prev); enter(secs[i]); }
    const cur = secs[idx], v = verseOf[cur.name];
    // "Here comes a stop!" just before a verse (Standard)
    const nx = secs[idx + 1];
    if (!lit && nx && verseOf[nx.name] && !verseOf[cur.name] && t >= nx.start - L.stopWarningSeconds && !warned.has(nx.name)) { warned.add(nx.name); if (!speaking()) say(80); }
    if (v) {
      const st = stops.find((x) => x.v === v);
      if (!lit && st.state === 'now') { const left = clamp((cur.end - t) / (cur.end - cur.start), 0, 1); $('[data-arc]', el).setAttribute('stroke-dashoffset', String(100 - left * 100)); }
      if (lit && st.state === 'now' && t >= cur.end - 0.12 && !waitLit && SONG.playing) { waitLit = true; songPause(0.25); }
    }
    if (t >= dur - 0.3 || (SONG.el && SONG.el.ended)) finish();
  };
  await say(...pre, L.intro[S.mode]);
  if (!sc.alive) return;
  preloadLines([55, 56, 57, 58, 59, 79, 80, 81, 82, 83]);
  songPlay(0);
}

// ---------- WIN ----------
async function screenWin(L, stars, { painted: wasPainted = false } = {}) {
  songPause(0.6);
  const before = new Set(piecesOpen().map((p) => p.id));
  const st = P().stars; st[L.n] = Math.max(st[L.n] || 0, stars); save();
  const fresh = piecesOpen().filter((p) => !before.has(p.id));
  host.dispatchEvent(new CustomEvent('game-finish', { detail: { level: L.n, mode: S.mode, stars }, bubbles: true, composed: true }));
  const next = D.levels.find((x) => x.n === L.n + 1);
  const el = show(`<div class="scr" style="background:${L.bg}">
    <div class="top">${homeBtn('Back to bus stops')}<div class="ttl"><div class="h f"><span style="color:${L.deep}">Level ${L.n}</span> · ${esc(L.name)}</div><div class="s">${modeName()}</div></div></div>
    <div class="panel" style="margin:auto">
      <div class="h">Level complete!</div>
      <div class="wst" role="img" aria-label="${stars} of 3 stars">${[0, 1, 2].map(() => IC.star.replace('<svg', '<svg')).join('')}</div>
      ${fresh.length ? `<div class="piece" data-piece><img src="${url('garage/coloring-bus.png')}" alt="">New for your bus: ${fresh.map((p) => esc(p.name)).join(' and ')}</div>` : ''}
      <div class="btns" data-btns style="visibility:hidden">
        <button class="bb w" data-again>${IC.undo}Play again</button>
        ${next ? `<button class="bb g" data-next>${IC.bus}Next stop</button>` : `<button class="bb g" data-garage>${IC.bus}Bus Garage</button>`}
      </div>
    </div></div>`, 'win');
  $('[data-home]', el).addEventListener('click', () => { sfx('button-tap'); stopAllSound(); screenSelect({ silent: true }); });
  $('[data-again]', el).addEventListener('click', () => { sfx('button-tap'); startLevel(L.n, { usePainted: wasPainted }); });
  $('[data-next]', el)?.addEventListener('click', () => { sfx('button-tap'); startLevel(next.n); });
  $('[data-garage]', el)?.addEventListener('click', () => { sfx('button-tap'); screenGarage(); });
  if (Object.keys(P().paint).length && $('[data-piece] img', el)) paintedBus().then((pb) => { const i = $('[data-piece] img', el); if (pb && i) i.src = pb.bus; }).catch(() => {});
  const sc = SC;
  sfx('level-complete-fanfare'); confetti();
  await say(84); if (!sc.alive) return;
  const svgs = $$('.wst svg', el);
  for (let i = 0; i < stars; i++) { await wait(380); if (!sc.alive) return; svgs[i].classList.add('on'); sfx('star-collect'); }
  await say(84 + stars); if (!sc.alive) return;
  if (fresh.length) {
    sfx('unlock-jingle'); later(400, () => sfx('unlock-sparkle')); $('[data-piece]', el)?.classList.add('pop');
    const lines = [89]; for (const p of fresh) if (p.line) lines.push(p.line);
    await say(...lines); if (!sc.alive) return;
  }
  $('[data-btns]', el).style.visibility = 'visible';
  say(88);
}

/* ================= BUS GARAGE ================= */
const G = { ready: null, w: 0, h: 0, gray: null, ids: null, lists: {}, pieceOf: {}, center: {} };
function loadImg(u) { return new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = u; }); }
function garageLoad() {
  if (G.ready) return G.ready;
  G.ready = (async () => {
    const [li, ri] = await Promise.all([loadImg(url('garage/coloring-bus.png')), loadImg(url('garage/regions.png'))]);
    const w = G.w = li.naturalWidth, h = G.h = li.naturalHeight;
    const px = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const a = px(li), b = px(ri), N = w * h;
    G.gray = new Uint8Array(N); G.ids = new Uint8Array(N);
    const acc = {};
    for (let i = 0; i < N; i++) {
      G.gray[i] = a[i * 4]; const id = G.ids[i] = b[i * 4];
      if (id && id !== 255) { (acc[id] ||= { n: 0, x: 0, y: 0 }); acc[id].n++; acc[id].x += i % w; acc[id].y += (i / w) | 0; }
    }
    for (const p of D.pieces) { let n = 0, x = 0, y = 0; for (const id of p.regions) { G.pieceOf[id] = p; if (acc[id]) { n += acc[id].n; x += acc[id].x; y += acc[id].y; } } G.center[p.id] = [x / n, y / n]; }
  })();
  G.ready.catch(() => { G.ready = null; });
  return G.ready;
}
// the bus's normal colours, for parts not painted yet when it drives in Level 5
const BUS_DEFAULT = { wheels: '#3A3F4B', windows: '#A9DDF5', doors: '#A9DDF5', body: '#FFC23D', bumpers: '#5B6170', lights: '#FFF1B0' };
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// paint = {regionId: paletteIndex}. Paint is multiplied over the line art so the black lines stay crisp.
function compose(paint, { alphaBg = false, locked = null } = {}) {
  const N = G.w * G.h, out = new ImageData(G.w, G.h), d = out.data, col = {};
  for (const [id, ci] of Object.entries(paint)) col[id] = hexRgb(PALETTE[ci][1]);
  if (locked) for (const id of locked) if (!col[id]) col[id] = LOCKED_GREY;
  if (alphaBg) for (const p of D.pieces) for (const id of p.regions) if (!col[id]) col[id] = hexRgb(BUS_DEFAULT[p.id] || '#FFC23D');
  for (let i = 0; i < N; i++) {
    const id = G.ids[i], g = G.gray[i], j = i * 4;
    if (id === 255) { d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = alphaBg ? 0 : 255; continue; }
    if (id === 0 && alphaBg) { d[j] = d[j + 1] = d[j + 2] = 28; d[j + 3] = 255 - g; continue; }
    const c = col[id];
    if (c) { d[j] = c[0] * g / 255; d[j + 1] = c[1] * g / 255; d[j + 2] = c[2] * g / 255; } else { d[j] = d[j + 1] = d[j + 2] = g; }
    d[j + 3] = 255;
  }
  return out;
}
// the painted bus as a sprite (level select hero, Garage tile, Level 5 route), plus its two wheels to spin
const PB = { key: '', p: null };
function paintedBus() {
  const key = S.mode + JSON.stringify(P().paint);
  if (PB.key === key && PB.p) return PB.p;
  PB.key = key;
  PB.p = garageLoad().then(async () => {
    const c = document.createElement('canvas'); c.width = G.w; c.height = G.h; c.getContext('2d').putImageData(compose(P().paint, { alphaBg: true }), 0, 0);
    const blob = (cv) => new Promise((res) => cv.toBlob((b) => res(URL.createObjectURL(b)), 'image/png'));
    const WP = [[371, 735], [1452, 736]], R = 132;
    const wheels = await Promise.all(WP.map(([x, y]) => {
      const k = document.createElement('canvas'); k.width = k.height = 2 * R; const g = k.getContext('2d');
      g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip(); g.drawImage(c, x - R, y - R, 2 * R, 2 * R, 0, 0, 2 * R, 2 * R);
      g.fillStyle = '#1E2A4A'; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.beginPath(); g.arc(R + Math.cos(a) * R * 0.27, R + Math.sin(a) * R * 0.27, R * 0.07, 0, Math.PI * 2); g.fill(); }
      return blob(k);
    }));
    return { bus: await blob(c), wheels, wheelPos: WP.map(([x, y]) => [x / G.w, y / G.h]), wheelR: R / G.w };
  });
  return PB.p;
}
async function screenGarage() {
  const el = show(`<div class="scr">
    <div class="top">${homeBtn('Back to bus stops').replace('class="rb"', 'class="rb" style="border-color:#F59E0B"')}
      <div class="ttl"><div class="h f" style="font-size:34px;color:${'#E65100'}">Bus Garage</div><div class="s">Color your bus. Finish levels to unlock more pieces.</div></div></div>
    <div class="gwrap">
      <div class="gframe" data-frame><canvas data-cv width="10" height="10" aria-label="Coloring page of the bus. Tap a part to paint it."></canvas>
        <div class="horn"><button data-horn aria-label="Beep the horn"><img src="${art('horn')}" alt=""></button><span>Beep!</span></div></div>
      <div class="gside">
        <div class="gbox"><div class="h">Pick a color</div>
          <div class="pal" role="group" aria-label="Colors">${PALETTE.map(([n, c], i) => `<button data-col="${i}" style="background:${c}" aria-label="${n}" aria-pressed="${i === 0}"></button>`).join('')}</div>
          <div class="gbtns"><button data-undo>${IC.undo}Undo</button><button data-clear>${IC.trash}Start over</button></div></div>
        <div class="gbox"><div class="h" data-ph></div><div class="plist" data-plist></div></div>
        <button class="drive" data-drive>${IC.bus}Drive my bus!</button>
      </div></div></div>`, 'garage');
  $('[data-home]', el).addEventListener('click', () => { sfx('button-tap'); stopAllSound(); screenSelect({ silent: true }); });
  const sc = SC;
  bubble(D.lines[96]?.text, false);
  preloadLines([96, 97, 98, 99, 100]); preloadSfx(['paint-fill-pop', 'horn-beep-garage-only']);
  // Part 7 loops under the Garage (ducked while Miss Tot talks). Started here, inside the tap that opened the Garage.
  // Not hosted yet: the Garage stays quiet (no silent clock needed, nothing follows the song).
  if (D.songs.p7) { songLoad('p7'); if (!SONG.missing && SONG.el) { SONG.el.loop = true; songPlay(0); } }
  say(96);
  try { await garageLoad(); } catch (e) { bubble('The coloring page did not load. Check the internet and try again.'); return; }
  if (!sc.alive) return;
  const cv = $('[data-cv]', el), frame = $('[data-frame]', el), ctx = cv.getContext('2d');
  cv.width = G.w; cv.height = G.h;
  let color = 0; const undo = []; let allSaid = false;
  const open = () => new Set(piecesOpen().map((p) => p.id));
  const lockedIds = () => { const o = open(); const s = new Set(); for (const p of D.pieces) if (!o.has(p.id)) for (const id of p.regions) s.add(id); return s; };
  const draw = () => ctx.putImageData(compose(P().paint, { locked: lockedIds() }), 0, 0);
  function chips() {
    for (const c of $$('.gchip', frame)) c.remove();
    const o = open(), k = cv.offsetWidth / G.w, ox = cv.offsetLeft, oy = cv.offsetTop;
    for (const p of D.pieces) if (!o.has(p.id)) {
      const [x, y] = p.chip ? [p.chip[0] * G.w, p.chip[1] * G.h] : G.center[p.id];
      frame.insertAdjacentHTML('beforeend', `<div class="gchip" data-chip="${p.id}" style="left:${ox + x * k}px;top:${oy + y * k}px">${IC.lock}${esc(p.name)}: Level ${p.unlockAfter}</div>`);
    }
    $('[data-ph]', el).textContent = `My bus pieces · ${o.size} of ${D.pieces.length}`;
    $('[data-plist]', el).innerHTML = D.pieces.map((p) => o.has(p.id) ? `<div class="y">${IC.check}${esc(p.name)}</div>` : `<div class="n">${IC.lock}${esc(p.name)}</div>`).join('');
  }
  draw(); chips();
  for (const b of $$('[data-col]', el)) b.addEventListener('click', () => { color = +b.dataset.col; sfx('button-tap', { gain: 0.6 }); for (const x of $$('[data-col]', el)) x.setAttribute('aria-pressed', String(x === b)); });
  const regionAt = (sx, sy) => {
    const at = (x, y) => (x < 0 || y < 0 || x >= G.w || y >= G.h) ? 255 : G.ids[y * G.w + x];
    let id = at(sx, sy); if (id && id !== 255) return id;
    for (let r = 3; r <= 24; r += 3) for (let a = 0; a < 16; a++) { const v = at(Math.round(sx + Math.cos(a * Math.PI / 8) * r), Math.round(sy + Math.sin(a * Math.PI / 8) * r)); if (v && v !== 255) return v; }
    return 0;
  };
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), sx = Math.floor((e.clientX - r.left) / r.width * G.w), sy = Math.floor((e.clientY - r.top) / r.height * G.h);
    const id = regionAt(sx, sy); if (!id) return;
    const p = G.pieceOf[id]; if (!p) return;
    if (!open().has(p.id)) { say(97); wiggle($(`[data-chip="${p.id}"]`, frame)); return; }
    const paint = P().paint; if (paint[id] === color) return;
    undo.push([id, paint[id]]); paint[id] = color; save(); draw(); sfx('paint-fill-pop');
    const total = D.pieces.reduce((n, q) => n + q.regions.length, 0);
    if (!allSaid && Object.keys(paint).length >= total) { allSaid = true; say(100); }
  });
  $('[data-undo]', el).addEventListener('click', () => { const u = undo.pop(); if (!u) return; sfx('button-tap'); const paint = P().paint; if (u[1] == null) delete paint[u[0]]; else paint[u[0]] = u[1]; save(); draw(); });
  $('[data-clear]', el).addEventListener('click', () => { sfx('button-tap'); P().paint = {}; undo.length = 0; save(); draw(); say(98); });
  let lastHorn = 0;
  $('[data-horn]', el).addEventListener('pointerdown', (e) => {   // tap toy: no score, no Miss Tot line, never in the song
    const n = performance.now(); if (n - lastHorn < 300) return; lastHorn = n;
    sfx('horn-beep-garage-only'); const b = e.currentTarget; b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce');
  });
  $('[data-drive]', el).addEventListener('click', (e) => {
    if (!unlocked(5)) { wiggle(e.currentTarget); say(5); return; }
    sfx('button-tap'); startLevel(5, { pre: [99], usePainted: true });
  });
}

/* ================= ELEMENT ================= */
let fontsAdded = false;
function addFonts() {   // @font-face in a shadow root is ignored, so the fonts go in the page head
  if (fontsAdded || document.querySelector('link[data-attt-fonts]')) return; fontsAdded = true;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.atttFonts = '';
  l.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@700;800;900&display=swap';
  document.head.appendChild(l);
}
class AllThroughTheTown extends HTMLElement {
  static get observedAttributes() { return ['progress']; }
  attributeChangedCallback(n, o, v) { if (n === 'progress' && v && D.levels.length) { mergeRemote(v); } }
  connectedCallback() {
    if (this._on) return; this._on = true; host = this;
    if (this.shadowRoot) {   // put back on the page: start again from the title
      root = this.shadowRoot; stage = $('#stage'); bubbleEl = $('#bubble'); this._ro?.observe(this);
      const loop = () => { if (!this.isConnected) return; SC.tick?.(); idleCheck(); this._raf = requestAnimationFrame(loop); };
      if (D.levels.length) screenTitle(); this._raf = requestAnimationFrame(loop); return;
    }
    BASE = this.getAttribute('data-url') || (SCRIPT_URL ? new URL('./', SCRIPT_URL).href : new URL('./', location.href).href);
    if (!BASE.endsWith('/')) BASE += '/';
    addFonts();
    root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div id="stage"><div id="screen"></div>
      <div id="bubble" aria-live="polite"><div class="mt">${IC.speak}</div><div style="min-width:0"><div class="lab">MISS TOT SAYS</div><div class="txt"></div></div><div class="side"></div></div>
      <div id="loading">Loading…</div></div><div id="rot">${IC.rotate}<button aria-label="Keep playing"></button></div>`;
    stage = $('#stage'); bubbleEl = $('#bubble');
    $('#rot button').addEventListener('click', () => this.classList.remove('portrait'));
    const fit = () => {
      const r = this.getBoundingClientRect(); if (!r.width || !r.height) return;
      scale = Math.min(r.width / W, r.height / H);
      stage.style.transform = `translate(${(r.width - W * scale) / 2}px,${(r.height - H * scale) / 2}px) scale(${scale})`;
      this.classList.toggle('portrait', r.height > r.width * 1.15 && !this._rotOk);
    };
    this._ro = new ResizeObserver(fit); this._ro.observe(this); fit();
    $('#rot button').addEventListener('click', () => { this._rotOk = true; });
    stage.addEventListener('pointerdown', () => { lastInput = performance.now(); if (!AU.unlocked) audioUnlock(); }, true);
    loadSave();
    if (QS.has('debug')) window.__attt = { SONG, songTime, songSeek, songPlay, S, D, sections, screenWin, startLevel, get SC() { return SC; } };   // testing only
    const loop = () => { if (!this.isConnected) return; SC.tick?.(); idleCheck(); this._raf = requestAnimationFrame(loop); };
    loadData().then(() => {
      $('#loading').remove();
      const pr = this.getAttribute('progress'); if (pr) mergeRemote(pr);
      audioCreate();
      preloadLines([1, 10]);
      if (QS.has('garage')) screenGarage();
      else if (QS.get('level')) {
        if (QS.get('mode') === 'lit' || QS.get('mode') === 'std') S.mode = QS.get('mode');
        screenSelect({ silent: true }); bubble('Tap anywhere to start the level (test link).');
        stage.addEventListener('click', () => startLevel(+QS.get('level')), { once: true });
      } else screenTitle();
      this._raf = requestAnimationFrame(loop);
    }).catch((e) => { console.error(e); $('#loading').textContent = 'The game did not load. Check the internet and try again.'; });
  }
  disconnectedCallback() { this._on = false; cancelAnimationFrame(this._raf); this._ro?.disconnect(); newScope(); stopAllSound(); }
}
customElements.define('all-through-the-town', AllThroughTheTown);
})();

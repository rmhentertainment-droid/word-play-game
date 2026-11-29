// <coin-crew-market> — Coin Crew Market, the money game for totsmots.com (Kids mode > Games). Ages 3–8.
// Customers ask for things; the player drags real coins into the till and Miss Tot counts the coins on the beat.
// The mechanic is the lesson, the song is the clock, and nothing ever says "wrong": a coin that isn't the one asked for
// is named and slides home, extra coins are tapped back. A session is three customers, then the song's ending and
// "Shop's closed!". Plain JavaScript, no build step, one self-contained custom element (shadow DOM).
//
// Levels: 1 Name that coin (Countin With The Crew, Pt. 1) · 2 Make the amount (Pt. 2) · 3 Limited purse (Pt. 1)
//         4 Two items, one total (Pt. 2) · 5 Change for a dollar (Pt. 3, The Crew only)
// Modes:  The Crew (ages 5–8) and Littles (ages 3–5: no quarters, lower prices, slower counting, values always shown)
//
// Files next to this script:
//   songs.json   the three song records from the Wix Songs collection (tools/pull-song.mjs coin-crew-market; never type a
//                title by hand), plus each song's beat grid and loop points
//   (songs)      streamed from the Wix Songs links in songs.json; song files are never kept in this public repo
//   voice/       Miss Tot's 295 lines, one MP3 per game key; voice/voice.json holds each line's speech onset and level gain
//   art/         Arthur's art (coins, goods, characters, till, stall, $1 bill front/back, Counting Coins single art)
//   fonts/       Lato 700/900 (OFL)
// Attributes:
//   exit-label   set when drawn inside Kids mode: shows a back button on the title screen (fires game-exit)
//   data-url     folder holding the files above (defaults to the folder this script came from)
// Events: game-audio {playing}, game-exit, game-finish {level, mode, customers, total, coins}. The song announces itself
// with window event "tm-media-play" so the site music player fades out; other audio on the page is paused while it plays.
// No ads, purchases, outbound links or data collection. The only thing saved is the Crew/Littles and level choice, on the
// device (localStorage "coincrewmarket-v1").
(() => {
const SCRIPT_URL = (typeof document !== 'undefined' && (document.currentScript?.src ||
  [...document.querySelectorAll('script[src]')].map((s) => s.src).find((u) => /coin-crew-market\.js(\?|$)/.test(u)))) || '';
const SAVE_KEY = 'coincrewmarket-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const BACK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CSS = `
:host{--teal:#00C7DF;--navy:#041146;--pink:#E4025C;--pale:#E8F5FD;--cream:#FFF8EC}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:host{display:block;position:relative;width:100%;height:100%;min-height:320px;margin:0;background:var(--navy);color:var(--navy);font-family:Lato,ui-rounded,system-ui,sans-serif;overflow:hidden;overscroll-behavior:none;contain:content}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}
img{display:block;user-select:none;-webkit-user-drag:none;pointer-events:none}
#app{display:flex;flex-direction:column;position:absolute;inset:0}


#viewport{flex:1 1 auto;position:relative;display:grid;place-items:center;min-height:0;background:radial-gradient(ellipse at 50% 40%,#0b2370 0%,var(--navy) 70%)}
#stage{position:relative;container-type:size;overflow:hidden;background:var(--pale);border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.45);touch-action:none;user-select:none;-webkit-user-select:none}
#stage.portrait{border-radius:22px}

.screen{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .45s ease,visibility 0s linear .45s}
.screen.on{opacity:1;visibility:visible;transition:opacity .45s ease}
.cover{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}

/* ---------- TITLE ---------- */
#title .cover{object-position:50% 50%}
#title .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(232,245,253,.0) 0%,rgba(232,245,253,0) 55%,rgba(4,17,70,.25) 100%)}
.title-block{position:absolute;left:50%;transform:translateX(-50%);text-align:center;display:flex;flex-direction:column;align-items:center}
.kicker{display:inline-block;background:var(--navy);color:#fff;font-weight:900;letter-spacing:.14em;text-transform:uppercase;border-radius:999px}
.kicker b{color:var(--teal)}
h1.logo{margin:0;font-weight:900;line-height:.92;color:var(--navy);letter-spacing:-.02em;text-shadow:0 .06em 0 #fff,0 0 .35em rgba(255,255,255,.9)}
h1.logo span{color:var(--pink)}
.cta{background:var(--pink);color:#fff;font-weight:900;border-radius:999px;box-shadow:0 .5em 0 #a10142,0 .9em 1.6em rgba(4,17,70,.35);transition:transform .12s, box-shadow .12s;display:inline-flex;align-items:center;gap:.45em}
.cta:active{transform:translateY(.35em);box-shadow:0 .15em 0 #a10142,0 .4em .8em rgba(4,17,70,.3)}
.cta svg{width:.9em;height:.9em}
.cta[disabled]{opacity:.7}
.modepick{display:flex;background:rgba(255,255,255,.88);border-radius:999px;padding:.25em;box-shadow:0 .3em .9em rgba(4,17,70,.15)}
.modepick button{border-radius:999px;font-weight:900;line-height:1.1;padding:.5em 1.1em;color:var(--navy)}
.modepick button small{display:block;font-weight:700;font-size:.72em;opacity:.7}
.modepick button[aria-pressed=true]{background:var(--navy);color:#fff}
.modepick button[aria-pressed=true] small{opacity:.85;color:var(--teal)}

.landscape .title-block{top:3.5cqh;width:60cqw;gap:1.5cqh}
.landscape .kicker{font-size:1.7cqh;padding:.6cqh 1.6cqh}
.landscape h1.logo{font-size:10.5cqh}
.landscape .cta{font-size:4.4cqh;padding:1.6cqh 5cqh}
.landscape .modepick{font-size:2.3cqh}
.portrait .title-block{top:4cqh;width:96cqw;gap:1.6cqh}
.portrait .kicker{font-size:3.2cqw;padding:1.2cqw 3.4cqw}
.portrait h1.logo{font-size:14cqw}
.portrait .cta{font-size:7.6cqw;padding:3cqw 9cqw}
.portrait .modepick{font-size:4cqw}

/* ---------- PLAY ---------- */
#play .scene{object-position:50% 50%}
.char{position:absolute}
.bobA{transform:translateY(calc(var(--bobA,0) * -0.7cqh))}
.bobB{transform:translateY(calc(var(--bobB,0) * -0.5cqh))}
#shopkeeper{overflow:hidden}
#shopkeeper img{width:100%}
#customer{transition:translate .6s cubic-bezier(.2,.9,.3,1.15), opacity .4s}
#customer:not(.in){translate:-40% 0;opacity:0}
#customer img{height:100%;width:auto}
#bubble{position:absolute;transform-origin:10% 95%;transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .2s}
#bubble:not(.in){transform:scale(.3);opacity:0}
#bubble .bub-img{width:100%}
.bub-in{position:absolute;left:9%;right:7%;top:9%;bottom:30%;display:flex;align-items:center;gap:5%}
.bub-in img{height:100%;width:auto;max-width:36%;object-fit:contain;filter:drop-shadow(0 .4cqh .5cqh rgba(4,17,70,.18))}
.bub-txt{display:flex;flex-direction:column;line-height:1.02}
#bubIn .bn{font-weight:900}
#bubIn .bp{font-weight:900;color:var(--pink)}
#bubIn .bp small{font-weight:700;color:var(--navy);opacity:.6;display:block;font-size:.5em;letter-spacing:.06em;text-transform:uppercase;margin-top:.35em}

#till{position:absolute;transition:filter .25s}
#till .till-img{width:100%;position:relative}
#till.hot{filter:drop-shadow(0 0 1.6cqh rgba(0,199,223,.95)) drop-shadow(0 0 .4cqh #fff)}
#till .dropring{position:absolute;left:4%;right:16%;top:44%;bottom:22%;border-radius:4% / 10%;border:.45cqh dashed rgba(255,255,255,0);transition:border-color .2s, background .2s;pointer-events:none}
#till.hot .dropring{border-color:#fff;background:rgba(0,199,223,.22)}
#till.win{filter:drop-shadow(0 0 2.2cqh rgba(255,214,90,.95))}
.lcd{position:absolute;left:37.5%;width:39.5%;top:10.6%;height:13.2%;display:grid;place-items:center;pointer-events:none}
#lcdNum{font-weight:900;color:var(--teal);font-variant-numeric:tabular-nums;letter-spacing:-.02em;text-shadow:0 0 .35em rgba(0,199,223,.85);line-height:1}
#lcdNum .c{font-size:.62em;margin-left:.04em}
#lcdNum.tick{animation:tick .45s cubic-bezier(.3,1.7,.5,1)}
@keyframes tick{0%{transform:scale(1.6);color:#fff}100%{transform:scale(1)}}
#drawer{position:absolute;inset:0;pointer-events:none}
.dcoin{position:absolute;translate:-50% -50%;border-radius:50%;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 0 .45cqh rgba(255,255,255,.95)) drop-shadow(0 .35cqh .35cqh rgba(4,17,70,.5))}
.dcoin img{width:100%;height:100%}
.dcoin.land{animation:land .32s cubic-bezier(.3,1.8,.5,1)}
@keyframes land{0%{scale:1.35}100%{scale:1}}
#till.win .dcoin::after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.9) 50%,transparent 65%);background-size:250% 100%;animation:gleam 1s ease-in-out infinite;mix-blend-mode:screen}
@keyframes gleam{0%{background-position:120% 0}100%{background-position:-120% 0}}

#tag{position:absolute;transform-origin:15% 30%}
#tag img{width:100%}
.tag-txt{position:absolute;left:24%;right:9%;top:24%;bottom:16%;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.tag-txt small{font-weight:900;letter-spacing:.12em;text-transform:uppercase;opacity:.55}
.tag-txt b{font-weight:900;color:var(--navy)}
#tag.swing{animation:swing 1.2s ease-out}
@keyframes swing{0%{rotate:-18deg}35%{rotate:8deg}65%{rotate:-3deg}100%{rotate:0}}

#rail{position:absolute;display:flex;align-items:center;gap:1.4%;padding:0 2.2%;background:var(--navy);border-radius:999px;box-shadow:0 .6cqh 1.4cqh rgba(4,17,70,.35), inset 0 0 0 .3cqh rgba(0,199,223,.35)}
#chips{display:flex;align-items:center;flex:0 1 auto;min-width:0}
.chip{position:relative;flex:0 0 auto;border-radius:50%;cursor:pointer;transition:margin .25s}
.chip img{width:100%;height:100%}
.chip.new{animation:chipin .35s cubic-bezier(.3,1.7,.5,1)}
@keyframes chipin{0%{scale:0}100%{scale:1}}
.chip.over{box-shadow:0 0 0 .35cqh var(--pink)}
.chip.over::after{content:"↩";position:absolute;right:-12%;top:-18%;background:var(--pink);color:#fff;border-radius:50%;width:48%;height:48%;font-size:.4em;display:grid;place-items:center;font-weight:900}
#gap{flex:0 0 auto;display:none}
#gap.show{display:block;animation:chipin .4s cubic-bezier(.3,1.7,.5,1)}
.slot{border-radius:50%;border:.38cqh dashed var(--teal);display:grid;place-items:center;color:var(--teal);font-weight:900;background:rgba(0,199,223,.1);animation:breathe 2s ease-in-out infinite}
@keyframes breathe{50%{background:rgba(0,199,223,.24)}}
#railMsg{flex:1 1 auto;min-width:0;color:#fff;font-weight:900;line-height:1.08;text-align:left;margin-left:2%}
#railMsg small{display:block;font-weight:700;font-size:.72em;opacity:.85;margin-top:.12em}
#railMsg em{font-style:normal;color:var(--teal)}
#railMsg.over em{color:#ff6fa6}
#railMsg.win em{color:#ffd65a}
#railMsg .dots i{display:inline-block;animation:dot 1s infinite;font-style:normal}
#railMsg .dots i:nth-child(2){animation-delay:.15s}#railMsg .dots i:nth-child(3){animation-delay:.3s}
@keyframes dot{50%{opacity:.2}}

#tray{position:absolute;display:flex;justify-content:space-evenly;align-items:center;background:linear-gradient(180deg,#fff 0%,var(--pale) 100%);border-radius:3cqh;box-shadow:0 1cqh 2.4cqh rgba(4,17,70,.28), inset 0 -.6cqh 0 rgba(4,17,70,.08);border:.35cqh solid #fff}
.portrait #tray{border-radius:5cqw}
.well{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;flex:1 1 0;touch-action:none}
.well .pit{position:absolute;top:50%;left:50%;width:calc(var(--D) * 1.12);aspect-ratio:1;translate:-50% -54%;border-radius:50%;background:radial-gradient(circle at 50% 40%,rgba(4,17,70,.10),rgba(4,17,70,.04) 60%,transparent 72%)}
.flip{position:relative;width:calc(var(--D) * var(--rel));aspect-ratio:1;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.3,1.4,.5,1);filter:drop-shadow(0 .5cqh .45cqh rgba(4,17,70,.4))}
.flip img{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.flip img.b{transform:rotateY(180deg)}
.well.flipped .flip{transform:rotateY(180deg)}
.well.pop .flip{animation:wellpop .5s cubic-bezier(.3,1.7,.5,1) backwards}
@keyframes wellpop{0%{scale:0}100%{scale:1}}
.well.beat .flip{scale:1.07}
.invite .well .flip{animation:invite .5s cubic-bezier(.3,1.7,.5,1)}
.invite .well:nth-child(2) .flip{animation-delay:.12s}.invite .well:nth-child(3) .flip{animation-delay:.24s}.invite .well:nth-child(4) .flip{animation-delay:.36s}
@keyframes invite{40%{transform:translateY(-14%) rotate(-6deg)}}
.val{position:absolute;bottom:4%;left:50%;translate:-50% 0;background:var(--navy);color:#fff;font-weight:900;border-radius:999px;padding:.15em .6em;line-height:1.15;white-space:nowrap;opacity:0;transform:translateY(30%);transition:opacity .25s, transform .25s}
.val b{color:var(--teal);font-weight:900}
.showvals .val, .well.flipped .val, .well.lifting .val{opacity:1;transform:none}
.well:focus-visible{outline:.4cqh solid var(--pink);outline-offset:-.6cqh;border-radius:2cqh}
.well[hidden]{display:none}

#echo{position:absolute;pointer-events:none;font-weight:900;color:var(--navy);translate:-50% -50%;opacity:0;line-height:1;text-shadow:0 .05em 0 #fff, 0 0 .25em #fff;white-space:nowrap}
#echo.go{animation:echo .9s cubic-bezier(.2,.9,.3,1)}
@keyframes echo{0%{opacity:0;scale:.6}18%{opacity:1;scale:1.12}62%{opacity:1;scale:1}100%{opacity:0;scale:.55;translate:-50% 30%}}
.plus{position:absolute;pointer-events:none;font-weight:900;color:#fff;background:var(--pink);border-radius:999px;padding:.1em .55em;translate:-50% -50%;animation:plus .9s ease-out forwards;white-space:nowrap}
.plus.minus{background:var(--navy)}
@keyframes plus{0%{opacity:0;transform:translateY(0) scale(.6)}15%{opacity:1;transform:translateY(-30%) scale(1.05)}100%{opacity:0;transform:translateY(-260%) scale(1)}}

/* landscape positions (16:9) */
.landscape{--D:14.5cqh}
.landscape.littles{--D:18.5cqh}
.landscape #shopkeeper{left:71.5cqw;top:16.5cqh;width:25cqw;height:54cqh}
.landscape #till{left:40.5cqw;width:32cqw;top:23.5cqh}
.landscape #lcdNum{font-size:6.6cqh}
.landscape #tag{left:28.2cqw;top:43cqh;width:12.5cqw}
.landscape .tag-txt small{font-size:1.25cqh}
.landscape .tag-txt b{font-size:5.4cqh}
.landscape #rail{left:39cqw;width:35cqw;top:69.6cqh;height:9cqh;font-size:2.5cqh}
.landscape .chip{width:6.6cqh;height:6.6cqh}
.landscape .slot{width:6.8cqh;height:6.8cqh;font-size:2.4cqh}
.landscape #customer{left:-1cqw;bottom:0;height:64cqh}
.landscape #bubble{left:15cqw;top:2.5cqh;width:28cqw}
.landscape #bubIn .bn{font-size:3.9cqh}
.landscape #bubIn .bp{font-size:5.6cqh}
.landscape #tray{left:37cqw;width:50cqw;bottom:1.8cqh;height:19.5cqh}
.landscape.littles #tray{left:39cqw;width:46cqw}
.landscape .val{font-size:2.1cqh}
.landscape #echo{font-size:13cqh}
.landscape .plus{font-size:2.6cqh}

/* portrait positions (9:19.5) */
.portrait{--D:20cqw}
.portrait.littles{--D:25cqw}
.portrait #bubble{left:39cqw;top:2.2cqh;width:59cqw}
.portrait #bubIn .bn{font-size:5cqw}
.portrait #bubIn .bp{font-size:6.6cqw;white-space:nowrap}
.portrait #customer{left:-5cqw;top:8.5cqh;height:24.5cqh}
.portrait #shopkeeper{left:59cqw;top:20.5cqh;width:40cqw;height:19.5cqh}
.portrait #till{left:15cqw;width:82cqw;top:34.5cqh}
.portrait #lcdNum{font-size:13cqw}
.portrait #tag{left:-2cqw;top:46.5cqh;width:28cqw}
.portrait .tag-txt small{font-size:2.3cqw}
.portrait .tag-txt b{font-size:9.5cqw}
.portrait #rail{left:4cqw;width:92cqw;top:65cqh;height:7.6cqh;font-size:4.3cqw}
.portrait .chip{width:11.5cqw;height:11.5cqw}
.portrait .slot{width:12cqw;height:12cqw;font-size:4.2cqw}
.portrait #tray{left:3cqw;width:94cqw;top:75cqh;height:15cqh}
.portrait .val{font-size:3.6cqw}
.portrait #echo{font-size:26cqw}
.portrait .plus{font-size:4.6cqw}

/* ---------- FX layer (flying coins) ---------- */
#fx{position:absolute;inset:0;pointer-events:none;z-index:50}
.fly{position:absolute;left:0;top:0;border-radius:50%;will-change:transform}
.fly img{width:100%;height:100%;border-radius:50%}
.fly .sh{position:absolute;inset:0;border-radius:50%;box-shadow:0 .6cqh 1cqh rgba(4,17,70,.45);transition:box-shadow .2s}
.fly.lift .sh{box-shadow:0 2.6cqh 2.6cqh rgba(4,17,70,.35)}
.fly .tagv{position:absolute;left:50%;top:-34%;translate:-50% 0;background:var(--navy);color:#fff;font-weight:900;border-radius:999px;padding:.1em .55em;white-space:nowrap;opacity:0;transition:opacity .15s}
.fly.lift .tagv{opacity:1}
.fly .tagv b{color:var(--teal)}
.landscape .fly .tagv{font-size:2.4cqh}
.portrait .fly .tagv{font-size:4.2cqw}

/* ---------- CELEBRATE ---------- */
#celebrate .cover{object-position:50% 50%}
.cel-head{position:absolute;left:50%;translate:-50% 0;text-align:center;line-height:.95}
.cel-head .small{font-weight:900;color:var(--navy);background:#fff;display:inline-block;border-radius:999px;padding:.15em .8em;box-shadow:0 .2em .6em rgba(4,17,70,.18)}
.cel-head .big{font-weight:900;color:var(--pink);text-shadow:0 .05em 0 #fff,0 0 .3em rgba(255,255,255,.95);letter-spacing:-.02em;margin-top:.12em}
.cel-head .big span{color:var(--navy)}
.cel-head.in .big{animation:bigin .7s cubic-bezier(.3,1.6,.5,1) backwards}
@keyframes bigin{0%{scale:.3;opacity:0}100%{scale:1;opacity:1}}
.recipe{position:absolute;left:50%;translate:-50% 0;display:flex;align-items:flex-end;justify-content:center;flex-wrap:wrap;background:rgba(255,255,255,.9);border-radius:999px;box-shadow:0 .8cqh 2cqh rgba(4,17,70,.2)}
.portrait .recipe{border-radius:6cqw}
.rc{display:flex;flex-direction:column;align-items:center;gap:.25em}
.rc img{filter:drop-shadow(0 .4cqh .4cqh rgba(4,17,70,.35))}
.rc b{font-weight:900;color:var(--navy);line-height:1}
.op{font-weight:900;color:var(--teal);align-self:center;line-height:1}
.rc.tot b{background:var(--pink);color:#fff;border-radius:999px;padding:.2em .6em}
.rc, .op{opacity:0}
.rc.on, .op.on{opacity:1;animation:wellpop .45s cubic-bezier(.3,1.7,.5,1)}
.cel-sub{position:absolute;left:50%;translate:-50% 0;font-weight:700;color:var(--navy);background:rgba(255,255,255,.88);border-radius:999px;padding:.3em 1em;white-space:nowrap}
.cel-sub b{font-weight:900;color:var(--pink)}
.cel-btns{position:absolute;left:50%;translate:-50% 0;display:flex;gap:1em;align-items:center;opacity:0;pointer-events:none;transition:opacity .4s}
.cel-btns.ready{opacity:1;pointer-events:auto}
.ghost{font-weight:900;color:var(--navy);background:rgba(255,255,255,.9);border-radius:999px;padding:.55em 1.2em}
#celCust,#celShop{position:absolute}
#celCust img,#celShop img{height:100%;width:auto}

.landscape .cel-head{top:6cqh}
.landscape .cel-head .small{font-size:3.4cqh}
.landscape .cel-head .big{font-size:13cqh}
.landscape .recipe{top:39cqh;padding:2cqh 3.4cqh;gap:1.4cqh;max-width:64cqw}
.landscape .rc b{font-size:2.8cqh}
.landscape .op{font-size:5cqh;padding-bottom:4.5cqh}
.landscape .cel-sub{top:63cqh;font-size:2.7cqh}
.landscape .cel-btns{bottom:5cqh}
.landscape .cel-btns .cta{font-size:3.6cqh;padding:1.3cqh 4cqh}
.landscape .cel-btns .ghost{font-size:2.6cqh}
.landscape #celCust{left:-2cqw;bottom:0;height:52cqh}
.landscape #celShop{right:2cqw;bottom:0;height:66cqh}

.portrait .cel-head{top:14.5cqh;width:96cqw}
.portrait .cel-head .small{font-size:5.6cqw}
.portrait .cel-head .big{font-size:12.5cqw}
.portrait .recipe{top:31.5cqh;padding:3cqw 3cqw;gap:1.4cqw;width:96cqw}
.portrait .rc b{font-size:4.6cqw}
.portrait .op{font-size:6.5cqw;padding-bottom:6.5cqw}
.portrait .cel-sub{top:49cqh;font-size:3.7cqw;white-space:normal;width:88cqw;text-align:center}
.portrait .cel-btns{top:59cqh;flex-direction:column;gap:2.4cqw;width:80cqw}
.portrait .cel-btns .cta{font-size:6.2cqw;padding:2.6cqw 7cqw;white-space:nowrap}
.portrait .cel-btns .ghost{font-size:4.4cqw}
.portrait #celCust{left:-8cqw;bottom:0;height:24cqh}
.portrait #celShop{right:-1cqw;bottom:0;height:28cqh}

/* v2: song chip, pips, shout card, closing, closed screen */
.songchip{display:inline-flex;align-items:center;gap:.7em;background:rgba(255,255,255,.92);border-radius:999px;padding:.35em 1.1em .35em .35em;box-shadow:0 .3em .9em rgba(4,17,70,.18);text-align:left}
.songchip img{border-radius:22%;box-shadow:0 .15em .4em rgba(4,17,70,.3)}
.sc-t{display:flex;flex-direction:column;line-height:1.08}
.sc-t small{font-weight:700;opacity:.65;font-size:.72em}
.sc-t b{font-weight:900;color:var(--pink)}
.sc-t em{font-style:normal;font-weight:700;font-size:.72em}
.landscape .songchip{font-size:2.5cqh}.landscape .songchip img{width:8.5cqh;height:8.5cqh}
.portrait .songchip{font-size:4.2cqw}.portrait .songchip img{width:15cqw;height:15cqw}
#pips{position:absolute;display:flex;align-items:center;gap:.45em;background:rgba(4,17,70,.82);color:#fff;font-weight:700;border-radius:999px;padding:.3em .8em;pointer-events:none}
#pips b{color:var(--teal);font-weight:900}
#pips span{margin-right:.3em}
#pips i{width:.7em;height:.7em;border-radius:50%;border:.14em solid var(--teal);display:block}
#pips i.done{background:var(--teal)}
#pips i.now{background:var(--pink);border-color:var(--pink);animation:breathe 1s ease-in-out infinite}
.landscape #pips{left:50%;translate:-50% 0;top:1.6cqh;font-size:1.9cqh}
.portrait #pips{left:3cqw;top:1.4cqh;font-size:3.2cqw}
#shout{position:absolute;border:.7cqh solid #fff;border-radius:1.6cqh;overflow:hidden;box-shadow:0 1.2cqh 2.6cqh rgba(4,17,70,.35);rotate:-6deg;transform-origin:30% 30%;opacity:0;scale:.4;transition:opacity .25s, scale .55s cubic-bezier(.3,1.7,.5,1)}
#shout.in{opacity:1;scale:1}
#shout img{width:100%}
.landscape #shout{left:2.5cqw;top:5cqh;width:16cqw}
.portrait #shout{left:3cqw;top:2cqh;width:24cqw;border-width:1.2cqw;border-radius:3cqw}
.closing{position:absolute;left:50%;translate:-50% 0;display:none;font-weight:900;color:#fff;background:var(--navy);border-radius:999px;padding:.5em 1.3em;white-space:nowrap}
#celebrate.last .cel-btns{display:none}
#celebrate.last .closing{display:block;animation:breathe 2s ease-in-out infinite}
.landscape .closing{bottom:6cqh;font-size:3cqh}
.portrait .closing{top:59cqh;font-size:4.4cqw}
#closed{background:var(--navy)}
#closed .cover{object-position:50% 40%}
.closed-panel{position:absolute;background:rgba(255,255,255,.95);box-shadow:0 1.4cqh 3cqh rgba(4,17,70,.45);display:flex;align-items:center}
.cp-head{display:flex;flex-direction:column;align-items:flex-start;gap:.3em}
.cp-kick{background:var(--pink);color:#fff;font-weight:900;border-radius:999px;padding:.2em .8em;font-size:.6em;letter-spacing:.04em}
.cp-big{font-weight:900;color:var(--navy);line-height:1}
.cp-big span{color:var(--pink)}
.cp-row{display:flex;align-items:flex-end;justify-content:center}
.cp-row .rc img{height:auto;filter:drop-shadow(0 .3cqh .5cqh rgba(4,17,70,.45))}
.cp-btns{display:flex;flex-direction:column;gap:.6em;align-items:stretch}
.landscape .closed-panel{left:3cqw;right:3cqw;bottom:3.5cqh;height:25cqh;border-radius:3cqh;padding:0 3cqw;gap:3cqw;justify-content:space-between}
.landscape .cp-big{font-size:5.4cqh}.landscape .cp-kick{font-size:2.4cqh}
.landscape .cp-row{gap:1.4cqh}.landscape .cp-row .rc b{font-size:2.6cqh}.landscape .cp-row .op{font-size:4.4cqh;padding-bottom:4cqh}
.landscape .cp-btns .cta{font-size:3cqh;padding:1.1cqh 3.4cqh}.landscape .cp-btns .ghost{font-size:2.2cqh}
.portrait .closed-panel{left:3cqw;right:3cqw;bottom:2cqh;top:52cqh;border-radius:6cqw;flex-direction:column;justify-content:space-evenly;padding:3cqw}
.portrait .cp-head{align-items:center;text-align:center}
.portrait .cp-big{font-size:9cqw}.portrait .cp-kick{font-size:4.4cqw}
.portrait .cp-row{gap:2cqw;flex-wrap:wrap}.portrait .cp-row .rc b{font-size:4.4cqw}.portrait .cp-row .op{font-size:7cqw;padding-bottom:6cqw}
.portrait .cp-btns .cta{font-size:6cqw;padding:2.4cqw 7cqw}.portrait .cp-btns .ghost{font-size:4.4cqw}
/* ---------- v4: levels ---------- */
.levelpick{display:flex;gap:.35em;background:rgba(255,255,255,.9);border-radius:1.3em;padding:.35em;box-shadow:0 .3em .9em rgba(4,17,70,.15)}
.levelpick button{display:flex;flex-direction:column;align-items:center;gap:.2em;border-radius:1em;padding:.4em .55em;color:var(--navy);min-width:4.4em}
.levelpick button b{display:grid;place-items:center;width:1.75em;height:1.75em;border-radius:50%;background:var(--pale);font-weight:900}
.levelpick button span{font-size:.7em;font-weight:700;white-space:nowrap}
.levelpick button[aria-pressed=true]{background:var(--navy);color:#fff}
.levelpick button[aria-pressed=true] b{background:var(--teal);color:var(--navy)}
.levelpick button[disabled]{opacity:.35;cursor:not-allowed}
.levelname{font-weight:900;color:var(--navy);background:rgba(255,255,255,.85);border-radius:999px;padding:.25em .9em}
.levelname small{font-weight:700;opacity:.7}
.landscape .levelpick{font-size:2.1cqh}.landscape .levelname{font-size:2.1cqh}
.portrait .levelpick{font-size:3.4cqw}.portrait .levelpick button{min-width:0;padding:.4em .35em;flex:1}.portrait .levelname{font-size:3.6cqw}
.songchip.noart{padding-left:1.1em}.songchip.noart img{display:none}

#bubble.shop .bub-img{transform:scaleX(-1)}
#bubble.shop{transform-origin:90% 95%}
.landscape #bubble.shop{left:45.5cqw}
.bub-ask{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;text-align:center;line-height:1.05}
.bub-ask .bp em{font-style:normal}
.bub-two{display:flex;align-items:center;justify-content:center;gap:4%;width:100%;height:100%}
.bub-two img{height:100%;width:auto;max-width:38%}
.bub-two i{font-style:normal;font-weight:900;color:var(--pink)}
.landscape .bub-two i{font-size:5cqh}.portrait .bub-two i{font-size:8cqw}

#tag2{position:absolute;transform-origin:15% 30%;display:none}
#tag2 img{width:100%}
#stage[data-two="1"] #tag2{display:block}
#stage[data-kind=ask] #tag{display:none}
.landscape[data-two="1"] #tag{top:34cqh;width:11cqw}
.landscape #tag2{left:28.2cqw;top:50cqh;width:11cqw}
.landscape #tag2 .tag-txt b{font-size:4.8cqh}.landscape[data-two="1"] #tag .tag-txt b{font-size:4.8cqh}
.portrait[data-two="1"] #tag{top:44cqh;width:24cqw}
.portrait #tag2{left:-2cqw;top:53.5cqh;width:24cqw}
.portrait #tag2 .tag-txt b{font-size:8cqw}

.well .cnt{position:absolute;top:6%;left:56%;background:var(--pink);color:#fff;font-weight:900;border-radius:999px;padding:.05em .5em;line-height:1.25;box-shadow:0 .2em .4em rgba(4,17,70,.3);display:none;z-index:2;pointer-events:none}
#stage[data-kind=purse] .well .cnt{display:block}
.well.empty .flip{opacity:.25;filter:grayscale(1)}
.well.empty{cursor:not-allowed}
.landscape .well .cnt{font-size:2.2cqh}.portrait .well .cnt{font-size:3.8cqw}
.chip.hint{animation:hintp .5s ease-in-out infinite alternate;box-shadow:0 0 0 .45cqh var(--teal)}
@keyframes hintp{to{translate:0 -18%}}
.chip.found{cursor:default}
.slot.q{border-color:#fff;color:#fff;background:rgba(255,255,255,.08)}
.well.nope .flip{animation:nope .5s ease}
@keyframes nope{20%{rotate:-10deg}40%{rotate:9deg}60%{rotate:-6deg}80%{rotate:3deg}}

#dollar{position:absolute;display:none;z-index:4;rotate:-5deg;aspect-ratio:3/1;filter:drop-shadow(0 .6cqh 1cqh rgba(4,17,70,.3));cursor:pointer}
#dollar img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#dollar .bk,#dollar.back .fr{display:none}#dollar.back .bk{display:block}
#dollar.in{display:block;animation:chipin .45s cubic-bezier(.3,1.7,.5,1)}
.landscape #dollar{left:25cqw;top:61cqh;width:13.5cqw}
.portrait #dollar{left:1cqw;top:57.3cqh;width:26cqw}

#rail.hot{box-shadow:0 0 0 .5cqh var(--teal),0 0 2.4cqh rgba(0,199,223,.9)}
#stage[data-kind=change] #rail{outline:.35cqh dashed rgba(255,255,255,.55);outline-offset:-.9cqh}
.recipe .sep{align-self:center;font-weight:700;color:var(--navy);opacity:.7;padding:0 .3em .2em}
.rc.dim{opacity:.45!important}
.rc .nm{font-weight:700;font-size:.8em;opacity:.8}
.landscape #lcdNum.small{font-size:4.4cqh}.portrait #lcdNum.small{font-size:8.5cqw}
.landscape .recipe{max-width:86cqw}
.cel-sub .left{display:inline-flex;gap:.2em;vertical-align:middle;margin-left:.3em}
.cel-sub .left img{height:1.35em;width:1.35em;opacity:.55}
.closed-panel.wt{flex-wrap:wrap;height:auto;row-gap:1.6cqh}
.landscape .closed-panel.wt{padding:2.2cqh 3cqw}
.closed-panel.wt .cp-head{flex-direction:row;align-items:center;gap:.8em;width:100%}
.closed-panel.wt .cp-big{white-space:nowrap}
.landscape .closed-panel.wt .cp-big{font-size:4.6cqh}
.closed-panel.wt .cp-row{flex-wrap:wrap;gap:.6em;justify-content:flex-start;flex:1}
.cp-btns .cta{white-space:nowrap}
#loading{position:absolute;inset:auto 0 2cqh 0;text-align:center;font-weight:700;color:var(--navy);opacity:.7;font-size:12px}

@media (prefers-reduced-motion:reduce){.bobA,.bobB{transform:none!important}*{animation-duration:.01ms!important}}

.exitbtn{position:absolute;left:1.4cqw;top:1.4cqw;z-index:30;width:7.5cqmin;height:7.5cqmin;min-width:44px;min-height:44px;border-radius:50%;background:rgba(255,255,255,.92);color:var(--navy);display:grid;place-items:center;box-shadow:0 .3em .9em rgba(4,17,70,.25)}
.exitbtn svg{width:55%;height:55%}
.loadbar{display:block;width:100%;height:.25em;border-radius:999px;background:rgba(255,255,255,.35);overflow:hidden;margin-top:.3em}.loadbar i{display:block;height:100%;width:0;background:#fff;transition:width .2s}
.cta:not([disabled]) .loadbar{display:none}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;transition-duration:.01s!important}}
`;
const MARKUP = `<div id="app">
  <div id="viewport">
    <div id="stage" class="landscape">

      <!-- TITLE -->
      <section id="title" class="screen on" aria-label="Title">
        %%EXIT%%
        <img class="cover" data-a="keyart" alt="">
        <div class="shade"></div>
        <div class="title-block">
          <span class="kicker">Tots Mots <b>Games</b></span>
          <h1 class="logo">Coin Crew<br><span>Market</span></h1>
          <span class="songchip noart" id="songChip"><img id="chipArt" data-a="counting-coins-single" alt=""><span class="sc-t"><small>Play along to</small><b id="chipTitle"></b><em id="chipCredit"></em></span></span>
          <div class="modepick" id="modePick" role="group" aria-label="Who's playing">
            <button data-v="std" aria-pressed="true">The Crew<small>ages 5–8</small></button>
            <button data-v="lit" aria-pressed="false">Littles<small>ages 3–5</small></button>
          </div>
          <div class="levelpick" id="levelPick" role="group" aria-label="Choose a level">
            <button data-l="1" aria-pressed="true" aria-label="Level 1, Name that coin"><b>1</b><span>Name it</span></button>
            <button data-l="2" aria-pressed="false" aria-label="Level 2, Make the amount"><b>2</b><span>Make it</span></button>
            <button data-l="3" aria-pressed="false" aria-label="Level 3, Limited purse"><b>3</b><span>Purse</span></button>
            <button data-l="4" aria-pressed="false" aria-label="Level 4, Two items, one total"><b>4</b><span>Two items</span></button>
            <button data-l="5" aria-pressed="false" aria-label="Level 5, Change for a dollar"><b>5</b><span>Change</span></button>
          </div>
          <div class="levelname" id="levelName"></div>
          <button class="cta" id="playBtn" disabled><svg viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="currentColor"/></svg><span>Loading…</span><span class="loadbar"><i></i></span></button>
        </div>
      </section>

      <!-- PLAY -->
      <section id="play" class="screen" aria-label="Market">
        <img class="cover scene" data-a="stall" alt="">
        <div id="shopkeeper" class="char bobA"><img data-a="shopkeeper" alt="Shopkeeper"></div>
        <div id="till">
          <img class="till-img" data-a="till" alt="Cash register">
          <div class="lcd"><span id="lcdNum">0<span class="c">¢</span></span></div>
          <div class="dropring"></div>
          <div id="drawer"></div>
        </div>
        <div id="tag"><img data-a="tag" alt=""><div class="tag-txt"><small>Price</small><b id="tagNum">17¢</b></div></div>
        <div id="tag2"><img data-a="tag" alt=""><div class="tag-txt"><small>Price</small><b id="tagNum2">6¢</b></div></div>
        <div id="dollar" role="img" aria-label="A one dollar bill: 100 cents"><img class="fr" data-a="bill-dollar-front" alt=""><img class="bk" data-a="bill-dollar-back" alt=""></div>
        <div id="rail" aria-live="polite"><div id="chips"></div><div id="gap"><div class="slot"><span id="gapNum"></span></div></div><div id="railMsg"></div></div>
        <div id="bubble"><img class="bub-img" data-a="bubble" alt=""><div class="bub-in" id="bubIn"></div></div>
        <div id="customer" class="char bobB"><img data-a="customer" alt="Customer"></div>
        <div id="tray" role="group" aria-label="Coin tray"></div>
        <div id="echo"></div>
        <div id="pips" aria-label="Customer progress"><span>Customer <b id="pipN">1</b> of 3</span><i></i><i></i><i></i></div>
      </section>

      <!-- CELEBRATE -->
      <section id="celebrate" class="screen" aria-label="You did it">
        <img class="cover" data-a="celebration" alt="">
        <div id="celCust" class="bobB"><img data-a="customer" alt=""></div>
        <div id="celShop" class="bobA"><img data-a="shopkeeper" alt=""></div>
        <div id="shout"><img data-a="counting-coins-single" alt="Counting Coins single art"></div>
        <div class="cel-head" id="celHead"><div class="small">Cha-ching! 🎉</div><div class="big">You made <span id="celAmt">17</span> cents!</div></div>
        <div class="recipe" id="recipe"></div>
        <div class="cel-sub" id="celSub"></div>
        <div class="cel-btns"><button class="cta" id="nextBtn"><svg viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="currentColor"/></svg>Next customer</button><button class="ghost" id="homeBtn">Back to title</button></div>
        <div class="closing" id="closingPill">Last customer — closing up shop…</div>
      </section>

      <!-- CLOSED (after customer 3, rides the song's outro) -->
      <section id="closed" class="screen" aria-label="Shop closed">
        <img class="cover" data-a="celebration" alt="">
        <div class="closed-panel">
          <div class="cp-head"><span class="cp-kick">Shop’s closed!</span><div class="cp-big">You made <span id="dayTot">0</span>¢ today!</div></div>
          <div class="cp-row" id="dayRow"></div>
          <div class="cp-btns"><button class="cta" id="againBtn"><svg viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9 Z" fill="currentColor"/></svg>Play again</button><button class="ghost" id="home2Btn">Back to title</button></div>
        </div>
      </section>

            <div id="fx"></div>
    </div>
  </div>
</div>`;

function boot(host, root, base, data) {
"use strict";
let alive=true;
const $=s=>root.querySelector(s), $$=s=>[...root.querySelectorAll(s)];
const A=new Proxy({},{get:(_,k)=>new URL(`art/${String(k)}.webp`,base).href});  // art files next to this script
const V={}, VM={}, VG={};   // Miss Tot: voice/<key>.mp3, [speech onset, speech end], level-match gain dB (voice/voice.json)
for(const [k,[on,end,db]] of Object.entries(data.voice.clips||{})){ V[k]=new URL(`voice/${k}.mp3`,base).href; VM[k]=[on,end]; VG[k]=db; }
const stage=$('#stage');

/* ================= CONFIG ================= */
const COINS={
  penny:  {v:1,  name:'penny',   rel:.785},
  nickel: {v:5,  name:'nickel',  rel:.874},
  dime:   {v:10, name:'dime',    rel:.738},
  quarter:{v:25, name:'quarter', rel:1}
};  // rel = real diameter ratio vs quarter (17.91 / 19.05 / 21.21 / 24.26 mm)
const ORDER_STD=['penny','nickel','dime','quarter'], ORDER_LIT=['penny','nickel','dime'];
const COMP={penny:[.205,.60],nickel:[.382,.615],dime:[.537,.64],quarter:[.705,.64]};  // till drawer slots (fractions of till image)
const COMP_Q=.165;
const GOODS={
  cookie: {say:'A cookie',   std:17, lit:11},
  apple:  {say:'An apple',   std:15, lit:6},
  juice:  {say:'A juice box',std:16, lit:10},
  banana: {say:'A banana',   std:18, lit:7},
  milk:   {say:'Some milk',  std:20, lit:12},
  flower: {say:'A flower',   std:21, lit:15},
  cupcake:{say:'A cupcake',  std:23, lit:13},
  ball:   {say:'A toy ball', std:25, lit:14}
};
// Song clocks, measured on each song (the Wix WAV) (beat = snare backbeat; loop seams chosen by matching audio either side, in whole 4-bar blocks).
const SONGS={};
for(const [k,r] of Object.entries(data.songs.songs||{})){
  SONGS[k]={title:r.title, credit:r.album||'', art:null, bpm:+r.bpm||120, BEAT0:+r.firstBeat||0, BAR0:+(r.firstBar??r.firstBeat)||0,
    LOOP_START:+r.loopFrom, LOOP_END:+r.loopAt, OUTRO:+(r.outro??r.loopAt),
    urls:[r.audioLight&&new URL(r.audioLight,base).href, r.audio].filter(Boolean),
    CUES:[[0,'Intro'],[+r.loopFrom,'Main'],[+(r.outro??r.loopAt),'Outro']]};
}
for(const k in SONGS) SONGS[k].SPB=60/SONGS[k].bpm;
const LEVELS={
  1:{name:'Name that coin',       kind:'ask',    song:'p1'},
  2:{name:'Make the amount',      kind:'amount', song:'p2'},
  3:{name:'Limited purse',        kind:'purse',  song:'p1'},
  4:{name:'Two items, one total', kind:'two',    song:'p2'},
  5:{name:'Change for a dollar',  kind:'change', song:'p3', crewOnly:true}
};
// Two-item order lines (batch 2): one recorded line per pair of goods; the item spoken first is shown first.
const PAIRS={};
Object.keys(V).forEach(k=>{ if(!k.startsWith('order-two-')) return; const rest=k.slice(10);
  for(const a of Object.keys(GOODS)){ const b=rest.slice(a.length+1); if(rest.startsWith(a+'-')&&GOODS[b]) PAIRS[[a,b].sort().join('+')]={key:k,items:[a,b]}; } });
let SONG=SONGS.p1;
const S={layout:'auto', mode:'std', voice:true, gaps:true, level:1, screen:'title', item:'cookie', items:[], price:17, customer:1, sales:[],
  voiceFree:0, paid:[], sum:0, shown:0, pending:0, lastReveal:0, lock:true, round:0, seq:0,
  asks:[], askIdx:0, found:[], purse:{}, hinted:false, lastAct:0, two:false, pairKey:null, itemPrice:0, bigShortFlag:false};
const LV=()=>LEVELS[S.level];

/* ================= LAYOUT ================= */
let curLayout='landscape';
function fit(){
  const vp=$('#viewport').getBoundingClientRect();
  let L=S.layout; if(L==='auto') L = vp.width/vp.height<1 ? 'portrait':'landscape';
  const ar = L==='landscape' ? 16/9 : 9/19.5, pad=16;
  let w=vp.width-pad*2, h=w/ar; if(h>vp.height-pad*2){h=vp.height-pad*2; w=h*ar;}
  if(S.layout==='auto' && vp.width<760){ w=vp.width; h=Math.min(vp.height, w/ar); if(h<vp.height){h=vp.height; w=Math.min(vp.width,h*ar);} }
  stage.style.width=Math.round(w)+'px'; stage.style.height=Math.round(h)+'px';
  stage.classList.toggle('landscape',L==='landscape'); stage.classList.toggle('portrait',L==='portrait');
  if(L!==curLayout){curLayout=L; fx.innerHTML='';}
}
const ro=new ResizeObserver(()=>fit()); ro.observe(host);
function setMode(v){
  S.mode=v;
  $$('#modePick button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v));
  stage.classList.toggle('littles',v==='lit');
  // Level 5 (change for a dollar) is Crew-only
  $$('#levelPick button[data-l="5"]').forEach(b=>b.disabled=(v==='lit'));
  if(v==='lit'&&S.level===5) setLevel(4,{restart:false});
  buildTray();
  savePrefs();
  if(S.screen!=='title') startLevel();
}
$$('#modePick button').forEach(b=>b.onclick=()=>setMode(b.dataset.v));
function setLevel(n,{restart=true}={}){
  n=+n; if(LEVELS[n].crewOnly&&S.mode==='lit') return;
  S.level=n;
  $$('#levelPick button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===n));
  const L=LEVELS[n], sg=SONGS[L.song];
  $('#levelName').innerHTML=`Level ${n} · ${L.name}${L.walk?' <small>(walk-through)</small>':''}`;
  $('#chipTitle').textContent=sg.title; $('#chipCredit').textContent=sg.credit;
  $('#songChip').classList.toggle('noart',!sg.art);
  if(S.screen==='title') setGaps(titleGaps());
  savePrefs(); if(ready) loadSong(L.song).then(updatePlayBtn); updatePlayBtn();
  if(restart&&S.screen!=='title') startLevel();
}
$$('#levelPick button').forEach(b=>b.onclick=()=>setLevel(b.dataset.l));

/* ================= GAP NOTES: mockup only (kept as no-ops so the flow code reads the same) ================= */
function setGaps(){} function addGap(){} function titleGaps(){ return []; }

/* ================= AUDIO ================= */
let ax, master, music, duck, sfx, vox, buf, src=null, srcGain=null, t0=0, songLoop=true, ready=false;
const VB={}, SB={};
async function decodeUrl(url){ const r=await fetch(url,{mode:'cors'}); if(!r.ok) throw new Error(r.status+' '+url); const ab=await r.arrayBuffer(); return await new Promise((res,rej)=>ax.decodeAudioData(ab,res,rej)); }
const songLoads={};
function loadSong(k){  // the Wix Songs link (audioLight, if a song ever has one, is tried first)
  return songLoads[k] ||= (async()=>{ for(const u of SONGS[k].urls){ try{ SB[k]=await decodeUrl(u); return SB[k]; }catch(e){ console.warn('song',k,u,e); } } SB[k]=null; return null; })();
}
let voiceDone=0, voiceTotal=1, voiceReady=null;
function loadVoice(){
  const keys=Object.keys(V); voiceTotal=keys.length||1; let i=0;
  const worker=async()=>{ while(i<keys.length){ const k=keys[i++]; try{ VB[k]=await decodeUrl(V[k]); }catch(e){ console.warn('clip',k,e); } voiceDone++; updatePlayBtn(); } };
  return Promise.all(Array.from({length:8},worker));
}
function updatePlayBtn(){
  const b=$('#playBtn'); if(!b) return; const sg=LV().song;
  const pct=Math.round(100*Math.min(1,(voiceDone/voiceTotal)*.8+(SB[sg]?.2:0)));
  const bar=b.querySelector('.loadbar i'); if(bar) bar.style.width=pct+'%';
  if(ready&&voiceDone>=voiceTotal&&SB[sg]){ b.disabled=false; b.querySelector('span').textContent="Let’s shop!"; }
  else if(ready&&voiceDone>=voiceTotal&&SB[sg]===null){ b.disabled=false; b.querySelector('span').textContent='Let’s shop! (no music)'; }
  else { b.disabled=true; b.querySelector('span').textContent='Loading…'; }
}
async function initAudio(){
  ax=new (window.AudioContext||window.webkitAudioContext)();
  master=ax.createGain(); master.connect(ax.destination);
  duck=ax.createGain(); duck.connect(master);
  music=ax.createGain(); music.gain.value=.85; music.connect(duck);
  sfx=ax.createGain(); sfx.gain.value=.55; sfx.connect(master);
  vox=ax.createGain(); vox.gain.value=1; vox.connect(master);
  ready=true;
  const first=loadSong(LV().song).then(updatePlayBtn);
  await Promise.all([loadVoice(),first]); updatePlayBtn();
  Object.keys(SONGS).forEach(k=>loadSong(k).then(updatePlayBtn));  // the other songs in the background
}
function useSong(id){ SONG=SONGS[id]; buf=SB[id]||null; }
function startSong(offset=0,{loop=true,when=null,xfade=0}={}){
  if(!buf){ stopSong(.1); emitAudio(true); return; }  // no song decoded: play on silently (Miss Tot still talks)
  const w=when??ax.currentTime+.06, old=src, oldG=srcGain;
  const s=ax.createBufferSource(); s.buffer=buf; s.loop=loop;
  if(loop){s.loopStart=SONG.LOOP_START; s.loopEnd=SONG.LOOP_END;}
  const g=ax.createGain(); s.connect(g); g.connect(music);
  if(xfade>0){g.gain.setValueAtTime(0,w); g.gain.linearRampToValueAtTime(1,w+xfade);}
  if(!old){music.gain.cancelScheduledValues(ax.currentTime); music.gain.setValueAtTime(.85,ax.currentTime);}
  s.start(w,offset);
  if(old){const f=Math.max(xfade,.03); oldG.gain.setValueAtTime(1,w); oldG.gain.linearRampToValueAtTime(0,w+f); old.stop(w+f+.02);}
  src=s; srcGain=g; t0=w-offset; songLoop=loop; emitAudio(true);
}
function stopSong(fade=.5){
  if(!src) return; const s=src, g=srcGain; src=null; srcGain=null;
  const n=ax.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value,n); g.gain.linearRampToValueAtTime(0,n+fade);
  s.stop(n+fade+.02); emitAudio(false);
}
function wrap(p){ return (songLoop&&p>=SONG.LOOP_END) ? SONG.LOOP_START+((p-SONG.LOOP_START)%(SONG.LOOP_END-SONG.LOOP_START)) : p; }
function songPos(){ if(!src) return -1; const p=wrap(ax.currentTime-t0); return (!songLoop&&p>buf.duration)?-1:p; }
// first grid line at/after audio-clock time ct. div: 1 beat, 2 half-bar, 4 bar (bars counted from BAR0)
function gridAt(ct,div=1){
  if(!src) return ct; const p0=ax.currentTime-t0; if(!songLoop&&p0>buf.duration) return ct;
  const p=wrap(p0+(ct-ax.currentTime)), g=SONG.SPB*div, o=(div%4===0)?SONG.BAR0:SONG.BEAT0;
  const k=Math.ceil((p-o)/g-1e-4); return ct+(o+k*g-p);
}
function nextGrid(div=1,minLead=.06){return gridAt(ax.currentTime+minLead,div);}
function cueAt(p){let c=SONG.CUES[0]; for(const x of SONG.CUES) if(p>=x[0]) c=x; return c;}
const Q=[];
function at(t,fn){Q.push({t,fn}); Q.sort((a,b)=>a.t-b.t);}
function clearQ(){Q.length=0;}

// placeholder SFX (synth) — production SFX are a separate pass
function tone(f,t,dur,g=.3,type='sine'){
  const o=ax.createOscillator(), e=ax.createGain(); o.type=type; o.frequency.value=f;
  e.gain.setValueAtTime(0,t); e.gain.linearRampToValueAtTime(g,t+.004); e.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(e); e.connect(sfx); o.start(t); o.stop(t+dur+.05);
}
function clink(type,t=ax.currentTime){const base={penny:2350,nickel:2100,dime:2800,quarter:1850}[type]||2300;
  tone(base,t,.28,.22); tone(base*1.51,t,.2,.13); tone(base*2.37,t+.002,.12,.06); tone(base*1.02,t+.07,.18,.08);}
function pick(t=ax.currentTime){tone(880,t,.06,.08,'triangle');}
function ding(t=ax.currentTime){
  [1318.5,1975.5,2637].forEach((f,i)=>tone(f,t+i*.004,1.6-i*.3,.18-i*.04)); tone(1318.5*2.76,t,.5,.04);
  const n=ax.createBufferSource(), nb=ax.createBuffer(1,ax.sampleRate*.12,ax.sampleRate), d=nb.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
  const hp=ax.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=3500; const g=ax.createGain(); g.gain.value=.25;
  n.buffer=nb; n.connect(hp); hp.connect(g); g.connect(sfx); n.start(Math.max(ax.currentTime,t-.09));
}

/* ================= VOICE: Miss Tot (standalone clips) ================= */
// Each clip starts early by its measured onset so the first syllable lands ON the grid line,
// and is level-matched with its manifest gain.
let vcur=null;
function vlen(k){const m=VM[k]; return m?m[1]-m[0]:0;}
function playV(k,t=ax.currentTime){
  if(!S.voice||!VB[k]) return;
  if(host._vlog&&src) host._vlog.push({k,pos:+wrap(t-t0).toFixed(3)});  // testing hook (index.html?log)
  const on=VM[k]?VM[k][0]:0, now=ax.currentTime+.01; let start=t-on, off=0;
  if(start<now){off=now-start; start=now;}
  if(vcur){const o=vcur; try{o.g.gain.setTargetAtTime(0,start,.012); o.s.stop(start+.06);}catch(e){}}
  const s_=ax.createBufferSource(), g=ax.createGain(); s_.buffer=VB[k]; g.gain.value=Math.pow(10,(VG[k]||0)/20);
  s_.connect(g); g.connect(vox); s_.start(start,Math.min(off,VB[k].duration-.01));
  duck.gain.cancelScheduledValues(start); duck.gain.setTargetAtTime(.5,start,.03);
  const me={s:s_,g}; vcur=me;
  s_.onended=()=>{ if(vcur===me){vcur=null; duck.gain.setTargetAtTime(1,ax.currentTime,.12);} };
}
// schedule a line on the grid, after whatever is being said now; returns its grid time
function sayNext(k,div=1,minLead=.05){ const t=gridAt(Math.max(ax.currentTime+minLead,S.voiceFree+.04),div); const seq=S.seq; S.voiceFree=t+vlen(k); at(t,()=>{ if(seq===S.seq) playV(k,t); }); return t; }
function stopV(){ if(vcur){try{vcur.s.stop();}catch(e){} vcur=null;} if(duck) duck.gain.setTargetAtTime(1,ax.currentTime,.1); }

/* ================= TRAY ================= */
function coinOrder(){return S.mode==='lit'?ORDER_LIT:ORDER_STD;}
function buildTray(){
  const tray=$('#tray'); tray.innerHTML='';
  coinOrder().forEach(k=>{
    const c=COINS[k];
    const w=document.createElement('button'); w.className='well'; w.dataset.c=k;
    w.setAttribute('aria-label',`${c.name}, ${c.v} cent${c.v>1?'s':''}. Press Enter to pay with it.`);
    w.style.setProperty('--rel',c.rel);
    w.innerHTML=`<span class="pit"></span><span class="flip"><img class="f" src="${A['coin-'+k+'-front']}" alt=""><img class="b" src="${A['coin-'+k+'-back']}" alt=""></span><span class="val">${c.name} <b>${c.v}¢</b></span><span class="cnt"></span>`;
    tray.appendChild(w); bindWell(w,k);
  });
  stage.classList.toggle('showvals',S.mode==='lit');
  updateBadges();
}
function updateBadges(){ $$('.well').forEach(w=>{ const k=w.dataset.c, n=S.purse[k]||0; if(LV().kind==='purse'){ w.querySelector('.cnt').textContent='×'+n; w.classList.toggle('empty',n<=0);} else w.classList.remove('empty'); }); }

/* ================= DRAG ================= */
const fx=$('#fx');
function sRect(el){const r=el.getBoundingClientRect(), s=stage.getBoundingClientRect(); return {x:r.left-s.left,y:r.top-s.top,w:r.width,h:r.height};}
function tillZone(){ const r=sRect($('#till')); const pad=(S.mode==='lit'?.30:.16)*r.w; return {x:r.x-pad,y:r.y-pad*.6,w:r.w+pad*2,h:r.h+pad*1.4}; }
function dishZone(){ const r=sRect($('#rail')); const p=r.h*.9; return {x:r.x-p,y:r.y-p*1.6,w:r.w+p*2,h:r.h+p*2.6}; }
// Level 5: change can be handed to the dish (rail), the customer, or onto the dollar — wherever a child would give it
function changeZones(){ const zs=[dishZone()]; ['#customer','#dollar'].forEach(sel=>{ const el=$(sel); if(el&&el.offsetParent!==null){ const r=sRect(el); if(r.w>0) zs.push(r);} }); return zs; }
function inDrop(cx,cy){ const zs=isChange()?changeZones():[tillZone()]; return zs.some(z=>cx>z.x&&cx<z.x+z.w&&cy>z.y&&cy<z.y+z.h); }
const isChange=()=>LV().kind==='change';
function dropEl(){ return isChange()?$('#rail'):$('#till'); }
function magnetTo(type){ if(isChange()){ const r=sRect($('#rail')); return {x:r.x+r.w*.35,y:r.y+r.h/2}; } return compCenter(type); }
function compCenter(type){const r=sRect($('#till')); const [fx_,fy]=COMP[type]; return {x:r.x+fx_*r.w, y:r.y+fy*r.h, d:r.w*COMP_Q*COINS[type].rel};}
function makeFly(type,r){
  const f=document.createElement('div'); f.className='fly';
  f.innerHTML=`<div class="sh"></div><img src="${A['coin-'+type+'-front']}" alt=""><span class="tagv">${COINS[type].name} <b>${COINS[type].v}¢</b></span>`;
  f.style.width=f.style.height=r.w+'px'; fx.appendChild(f); return f;
}
function place(f,x,y,s=1,rot=0){f.style.transform=`translate(${x}px,${y}px) rotate(${rot}deg) scale(${s})`;}
function canTake(type){ return !(LV().kind==='purse' && (S.purse[type]||0)<=0); }
function bindWell(w,type){
  let st=null;
  w.addEventListener('pointerdown',e=>{
    if(S.lock||S.screen!=='play') return;
    e.preventDefault(); w.setPointerCapture(e.pointerId);
    const cr=sRect(w.querySelector('.flip')); const s=stage.getBoundingClientRect();
    const px=e.clientX-s.left, py=e.clientY-s.top;
    st={id:e.pointerId,sx:px,sy:py,cr,ox:px-cr.x,oy:py-cr.y,x:cr.x,y:cr.y,vx:0,drag:false,touch:e.pointerType!=='mouse',f:null,raf:0,hot:false};
  });
  w.addEventListener('pointermove',e=>{
    if(!st||e.pointerId!==st.id) return;
    const s=stage.getBoundingClientRect(); const px=e.clientX-s.left, py=e.clientY-s.top;
    if(!st.drag && Math.hypot(px-st.sx,py-st.sy)>6){
      if(!canTake(type)){ w.classList.remove('nope'); void w.offsetWidth; w.classList.add('nope'); st=null; return; }
      st.drag=true; st.f=makeFly(type,st.cr); place(st.f,st.x,st.y);
      requestAnimationFrame(()=>st&&st.f&&st.f.classList.add('lift'));
      w.classList.add('lifting'); pick(); hideHint(); S.lastAct=ax.currentTime;
      const loop=()=>{ if(!st||!st.f) return;
        const lift=st.touch?st.cr.w*.42:st.cr.w*.08;
        let tx=st.px-st.ox, ty=st.py-st.oy-lift;
        const cx=tx+st.cr.w/2, cy=ty+st.cr.h/2;
        const hot=inDrop(cx,cy);
        if(hot!==st.hot){st.hot=hot; dropEl().classList.toggle('hot',hot);}
        if(hot){const c=magnetTo(type); tx+=(c.x-cx)*.22; ty+=(c.y-cy)*.22;}
        const nx=st.x+(tx-st.x)*.45, ny=st.y+(ty-st.y)*.45;
        st.vx=st.vx*.7+(nx-st.x)*.3; st.x=nx; st.y=ny;
        place(st.f,st.x,st.y,1.14,Math.max(-14,Math.min(14,st.vx*.9)));
        st.raf=requestAnimationFrame(loop);};
      st.raf=requestAnimationFrame(loop);
    }
    if(st){st.px=px; st.py=py;}
  });
  const end=e=>{
    if(!st||e.pointerId!==st.id) return;
    const s0=st; st=null; cancelAnimationFrame(s0.raf); w.classList.remove('lifting'); $('#till').classList.remove('hot'); $('#rail').classList.remove('hot');
    if(!s0.drag){ if(e.type==='pointerup') tapCoin(w,type); return; }
    if(s0.hot) dropOnTill(s0.f,type,{x:s0.x,y:s0.y,w:s0.cr.w},1.14);
    else returnFly(s0.f,s0.cr,{x:s0.x,y:s0.y});
  };
  w.addEventListener('pointerup',end); w.addEventListener('pointercancel',end);
  w.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&!S.lock&&S.screen==='play'){e.preventDefault();
      if(!canTake(type)){ w.classList.remove('nope'); void w.offsetWidth; w.classList.add('nope'); return; }
      const cr=sRect(w.querySelector('.flip')); const f=makeFly(type,cr); place(f,cr.x,cr.y); S.lastAct=ax.currentTime; dropOnTill(f,type,cr,1);}
  });
}
function tapCoin(w,type){
  w.classList.add('flipped'); clearTimeout(w._ft); w._ft=setTimeout(()=>w.classList.remove('flipped'),1500);
  pick(); playV('coin-'+type);
}
function returnFly(f,home,from,s0=1.14){
  f.classList.remove('lift');
  const a=f.animate([{transform:`translate(${from.x}px,${from.y}px) scale(${s0})`},{transform:`translate(${home.x}px,${home.y}px) scale(1)`}],{duration:S.mode==='lit'?420:320,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'forwards'});
  a.onfinish=()=>f.remove();
}
function dropOnTill(f,type,from,s0){
  const kind=LV().kind;
  if(kind==='ask' && type!==S.asks[S.askIdx]){ // not the asked coin: it slides home and Miss Tot names what it is
    const home=sRect($(`.well[data-c="${type}"] .flip`)); returnFly(f,home,from,s0); askWrong(type); return; }
  if(kind==='purse'){ S.purse[type]--; updateBadges(); }
  if(kind==='change'){ flyToDish(f,type,from,s0); return; }
  flyToTill(f,type,from,s0);
}
function flyToTill(f,type,from,s0){
  const c=compCenter(type), n=S.paid.filter(p=>p.type===type).length;
  const jitter=(Math.random()-.5)*.25*c.d, stackY=-Math.min(n,6)*c.d*.12;
  const tx=c.x+jitter-c.d/2, ty=c.y+stackY-c.d/2, sc=c.d/from.w;
  const mx=(from.x+tx)/2, my=Math.min(from.y,ty)-from.w*.5;
  f.classList.remove('lift');
  const a=f.animate([
    {transform:`translate(${from.x}px,${from.y}px) scale(${s0})`},
    {transform:`translate(${mx}px,${my}px) scale(${(s0+sc)/2+.08})`,offset:.45},
    {transform:`translate(${tx}px,${ty}px) scale(${sc})`}],{duration:S.mode==='lit'?330:240,easing:'cubic-bezier(.5,0,.75,1)',fill:'forwards'});
  a.onfinish=()=>{f.remove(); landCoin(type,{x:tx+c.d/2,y:ty+c.d/2,d:c.d});};
}

/* ---------- Level 5: change goes to the customer's dish (the count rail) ---------- */
function flyToDish(f,type,from,s0){
  const id=++uid, ch=chipEl(type,id); ch.style.visibility='hidden'; $('#chips').appendChild(ch); compressChips();
  const r=sRect(ch); f.classList.remove('lift');
  const a=f.animate([{transform:`translate(${from.x}px,${from.y}px) scale(${s0})`},{transform:`translate(${(from.x+r.x)/2}px,${Math.min(from.y,r.y)-from.w*.4}px) scale(${(s0+r.w/from.w)/2+.06})`,offset:.45},{transform:`translate(${r.x}px,${r.y}px) scale(${r.w/from.w})`}],{duration:S.mode==='lit'?330:240,easing:'cubic-bezier(.5,0,.75,1)',fill:'forwards'});
  a.onfinish=()=>{ f.remove(); if(S.screen!=='play'){ch.remove();return;} ch.style.visibility=''; clink(type);
    const v=COINS[type].v; floatPlus(`+${v}¢`,r.x+r.w/2,r.y-r.h*.3);
    S.paid.push({id,type,v,el:null,chip:ch}); hideHint(); S.sum+=v; compressChips(); enqueueReveal(S.sum); };
}

/* ================= TILL ================= */
let uid=0;
function drawerCoin(type,pos,id){
  const tr=sRect($('#till'));
  const d=document.createElement('div'); d.className='dcoin land'; d.dataset.id=id;
  d.style.left=((pos.x-tr.x)/tr.w*100)+'%'; d.style.top=((pos.y-tr.y)/tr.h*100)+'%';
  d.style.width=(pos.d/tr.w*100)+'%'; d.style.aspectRatio='1'; d.style.rotate=((Math.random()-.5)*30)+'deg';
  d.innerHTML=`<img src="${A['coin-'+type+'-front']}" alt="">`; $('#drawer').appendChild(d); return d;
}
function chipEl(type,id,clickable=true){
  const ch=document.createElement('button'); ch.className='chip new'+(clickable?'':' found'); ch.dataset.id=id;
  ch.setAttribute('aria-label',clickable?`Take back ${COINS[type].name}`:COINS[type].name);
  ch.innerHTML=`<img src="${A['coin-'+type+'-front']}" alt="">`; if(clickable) ch.onclick=()=>takeBack(id); return ch;
}
function landCoin(type,pos){
  if(S.screen!=='play') return;
  const v=COINS[type].v, id=++uid, kind=LV().kind;
  const d=drawerCoin(type,pos,id); clink(type);
  if(kind==='ask'){ askRight(type,id,d); return; }
  d.onclick=()=>takeBack(id);
  floatPlus(`+${v}¢`,pos.x,pos.y-pos.d*.6);
  const ch=chipEl(type,id); $('#chips').appendChild(ch);
  S.paid.push({id,type,v,el:d,chip:ch}); hideHint(); clearHint();
  S.sum+=v; compressChips(); enqueueReveal(S.sum);
}
function takeBack(id){
  if(S.lock) return;
  const i=S.paid.findIndex(p=>p.id===id); if(i<0) return;
  const p=S.paid.splice(i,1)[0];
  const r=sRect(p.el||p.chip); if(p.el) p.el.remove(); p.chip.remove();
  if(LV().kind==='purse'){ S.purse[p.type]++; updateBadges(); }
  const well=$(`.well[data-c="${p.type}"] .flip`);
  if(well){const h=sRect(well); const f=makeFly(p.type,r); place(f,r.x,r.y);
    const a=f.animate([{transform:`translate(${r.x}px,${r.y}px) scale(1)`},{transform:`translate(${(r.x+h.x)/2}px,${Math.min(r.y,h.y)-r.w}px) scale(${(1+h.w/r.w)/2})`,offset:.5},{transform:`translate(${h.x}px,${h.y}px) scale(${h.w/r.w})`}],{duration:380,easing:'ease-in-out',fill:'forwards'}); a.onfinish=()=>f.remove();}
  pick(); floatPlus(`−${p.v}¢`,r.x+r.w/2,r.y,true); S.lastAct=ax.currentTime; clearHint();
  S.sum-=p.v; compressChips(); enqueueReveal(S.sum);
}
function compressChips(){
  const ch=$$('#chips .chip'), n=ch.length, max= curLayout==='landscape'? 6 : 5;
  ch.forEach((c,i)=>{c.style.marginLeft = i===0?'0': (n>max? `-${Math.min(70,(n-max)*9+20)}%` : '-8%'); c.classList.remove('over');});
}
function floatPlus(t,x,y,minus){const e=document.createElement('div'); e.className='plus'+(minus?' minus':''); e.textContent=t; e.style.left=x+'px'; e.style.top=y+'px'; fx.appendChild(e); setTimeout(()=>e.remove(),950);}
function setLCD(txt){const n=$('#lcdNum'); n.innerHTML=txt; n.classList.toggle('small',!txt.includes('class="c"')); n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick');}
function cents(v){return `${v}<span class="c">¢</span>`;}
function echo(txt){ const l=sRect($('.lcd')); const e=$('#echo'); e.textContent=txt; e.style.left=(l.x+l.w/2)+'px'; e.style.top=(l.y-l.h*.4)+'px'; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }

/* ---------- counting (Levels 2–4) ---------- */
function enqueueReveal(v){
  const div=S.mode==='lit'?2:1, g=SONG.SPB*div, seq=S.seq;
  let t=nextGrid(div,.05); const minT=Math.max(S.lastReveal+g, S.voiceFree);
  if(t<minT-.005) t=gridAt(minT,div);
  S.lastReveal=t; S.voiceFree=t+((v>0&&v<=100)?vlen('n'+v)+.04:0); S.pending++; renderRail();
  at(t,()=>{ if(seq!==S.seq) return; S.pending--; reveal(v,t); });
}
function reveal(v,t){
  S.shown=v; setLCD(cents(v)); echo(v+'¢'); renderRail();
  if(v>0) playV('n'+v,t);
  if(S.pending===0){
    if(v===S.price && S.sum===S.price){ win(t); return; }
    const seq=S.seq, snap=S.sum, div=S.mode==='lit'?2:1;
    const ft=gridAt(Math.max(t+SONG.SPB*div*2, S.voiceFree+.12),div);
    at(ft,()=>{ if(seq!==S.seq||S.pending||S.sum!==snap||S.lock) return;
      if((snap>0||isChange())&&snap<S.price){const m=S.price-snap; if(m<=49){playV('short'+m,ft); S.voiceFree=ft+vlen('short'+m);} else if(!S.bigShortFlag){S.bigShortFlag=true; addGap(`No clip for “${m} more cents to go” (short lines stop at 49) — rail text only`);} }
      else if(snap>S.price){const m=snap-S.price; const k=m<=24?'over'+m:'over-generic'; playV(k,ft); S.voiceFree=ft+vlen(k);}
      if(LV().kind==='purse') watchStuck(snap);
    });
  }
}
function renderRail(){
  const msg=$('#railMsg'), gap=$('#gap'); msg.className='';
  if(LV().kind==='ask'){ renderAskRail(); return; }
  if(S.pending>0){ gap.classList.remove('show'); msg.innerHTML=`<span class="dots">Counting<i>.</i><i>.</i><i>.</i></span>`; return; }
  const v=S.shown, p=S.price;
  if(S.hintOn){ gap.classList.remove('show'); msg.innerHTML=`<em>Try swapping a coin!</em><small>${p-v} more to go — but not with these</small>`; return; }
  if(isChange()){
    if(v<p){ gap.classList.add('show'); $('#gapNum').textContent=(p-v)+'¢'; msg.innerHTML= S.paid.length? `<em>${p-v} more</em> to 100¢<small>Count up from ${v}¢</small>` : `Count up to <em>100¢</em><small>Drag her change here</small>`; }
    else if(v>p){ gap.classList.remove('show'); msg.className='over'; msg.innerHTML=`<em>${v-p}¢ extra</em><small>Tap a coin to take it back</small>`; $$('#chips .chip').slice(-1).forEach(c=>c.classList.add('over')); }
    else { gap.classList.remove('show'); msg.className='win'; msg.innerHTML=`<em>100¢</em> — change made!<small>${p-S.itemPrice}¢ back to her</small>`; }
    return; }
  if(S.paid.length===0){ gap.classList.add('show'); $('#gapNum').textContent=p+'¢'; msg.innerHTML=`Make <em>${p}¢</em><small>${LV().kind==='purse'?'Use the coins in your purse':'Drag coins into the till'}</small>`; return; }
  if(v<p){ gap.classList.add('show'); $('#gapNum').textContent=(p-v)+'¢'; msg.innerHTML=`<em>${p-v} more</em> cent${p-v>1?'s':''}<small>to go!</small>`; }
  else if(v>p){ gap.classList.remove('show'); msg.className='over'; msg.innerHTML=`<em>${v-p}¢ extra</em><small>Tap a coin to take it back</small>`; $$('#chips .chip').slice(-1).forEach(c=>c.classList.add('over')); }
  else { gap.classList.remove('show'); msg.className='win'; msg.innerHTML=`<em>${p}¢</em> — exactly!<small>Cha-ching!</small>`; }
}
function win(t){
  S.lock=true; ding(Math.max(t,ax.currentTime));
  $('#till').classList.add('win'); renderRail(); clearHint();
  const kind=LV().kind;
  if(kind==='change'){ S.sales.push({item:S.item,price:S.itemPrice}); sayNext('change-'+(100-S.itemPrice)); sayNext('l5-win'); }
  else { S.sales.push(S.two?{items:S.items.slice(),price:S.price}:{item:S.item,price:S.price,coins:S.paid.map(p=>p.type)});
    sayNext('cheer');
    if(kind==='purse') sayNext('l3-right-coins'); }  // Level 3 win line
  const go=gridAt(Math.max(S.voiceFree+.35, t+1.6),4);
  const seq=S.seq; at(go,()=>{ if(seq===S.seq) showCelebrate(); });
}

/* ---------- Level 1: Name that coin ---------- */
function setAskBubble(){
  const k=S.asks[S.askIdx];
  $('#bubIn').innerHTML=`<div class="bub-ask"><span class="bn">Can I have a</span><span class="bp"><em>${k}</em>?</span></div>`;
}
function renderAskRail(){
  const ch=$('#chips'); ch.innerHTML='';
  S.found.forEach((t,i)=>ch.appendChild(chipEl(t,'f'+i,false)));
  for(let i=S.found.length;i<S.asks.length;i++){ const s=document.createElement('div'); s.className='slot q'; s.style.marginLeft='4%'; s.textContent='?'; ch.appendChild(s); }
  $('#gap').classList.remove('show');
  const msg=$('#railMsg'); const want=S.asks[S.askIdx];
  if(S.askIdx>=S.asks.length){ msg.className='win'; msg.innerHTML=`<em>All ${S.asks.length} found!</em><small>Cha-ching!</small>`; }
  else if(S.wrong){ msg.innerHTML=`That’s a <em>${S.wrong}</em><small>Find the ${want}</small>`; }
  else msg.innerHTML=`Find the <em>${want}</em><small>Drag it into the till</small>`;
}
function askRight(type,id,el){
  S.found.push(type); S.askIdx++; S.wrong=null; S.paid.push({id,type,v:COINS[type].v,el,chip:null});
  setLCD(`${S.askIdx}/${S.asks.length}`); echo(cap(type)+'!'); renderAskRail(); hideHint();
  S.lock=true; const seq=S.seq;
  sayNext('coin-'+type);
  if(S.askIdx>=S.asks.length){
    const t=gridAt(S.voiceFree+.1,1); at(t,()=>{ if(seq===S.seq){ ding(t); $('#till').classList.add('win'); } });
    S.sales.push({ask:true,coins:S.found.slice()});
    sayNext('cheer');
    const go=gridAt(S.voiceFree+.35,4); at(go,()=>{ if(seq===S.seq) showCelebrate(); });
  } else {
    const nt=gridAt(S.voiceFree+.3,2);
    at(nt,()=>{ if(seq!==S.seq) return; setAskBubble(); popBubble(); playV('ask-'+S.asks[S.askIdx],nt); S.voiceFree=nt+vlen('ask-'+S.asks[S.askIdx]); S.lock=false; renderAskRail(); });
  }
}
function askWrong(type){
  S.wrong=type; S.lock=true; renderAskRail();
  const w=$(`.well[data-c="${type}"]`); w.classList.remove('nope'); void w.offsetWidth; w.classList.add('nope');
  const seq=S.seq; sayNext('coin-'+type);           // names the coin they picked: information, not failure
  const want=S.asks[S.askIdx], nt=gridAt(S.voiceFree+.25,2);
  S.voiceFree=nt+vlen('ask-'+want);
  at(nt,()=>{ if(seq!==S.seq) return; playV('ask-'+want,nt); S.lock=false; });
}
function popBubble(){ const b=$('#bubble'); b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); }

/* ---------- Level 3: Limited purse ---------- */
function solvable(target,purse){  // can some sub-collection of the purse make exactly `target`?
  if(target===0) return true; if(target<0) return false;
  let can=new Set([0]);
  for(const k of Object.keys(purse)) for(let i=0;i<(purse[k]||0);i++){ const nx=new Set(can); can.forEach(s=>{ if(s+COINS[k].v<=target) nx.add(s+COINS[k].v); }); can=nx; }
  return can.has(target);
}
function bigFirstOvershoots(target,purse){  // a child grabbing the biggest coins first goes over
  const list=[]; for(const k of Object.keys(purse)) for(let i=0;i<purse[k];i++) list.push(COINS[k].v);
  list.sort((a,b)=>b-a); let s=0; for(const v of list){ s+=v; if(s>=target) break; } return s>target;
}
function genPurse(target){
  const types=coinOrder(), lit=S.mode==='lit', [nMin,nMax]=lit?[3,6]:[5,9];
  for(let tries=0;tries<20000;tries++){
    const n=nMin+Math.floor(Math.random()*(nMax-nMin+1)), p={}; types.forEach(t=>p[t]=0);
    for(let i=0;i<n;i++){ const t=types[Math.floor(Math.random()*types.length)]; p[t]++; }
    const total=types.reduce((s,t)=>s+p[t]*COINS[t].v,0);
    if(total<=target) continue;
    if(types.some(t=>COINS[t].v===target&&p[t]>0)) continue;           // no single-coin answers
    if(!solvable(target,p)) continue;
    if(tries<15000&&!bigFirstOvershoots(target,p)) continue;           // decoy: biggest-first overshoots
    return p;
  }
  const p={}; types.forEach(t=>p[t]=0); p.penny=target; return p;
}
function watchStuck(snap){  // stuck = nothing left in the purse can finish the amount
  if(S.hinted||S.lock||snap>=S.price) return;
  if(solvable(S.price-snap,S.purse)) return;
  const seq=S.seq, since=S.lastAct, t=gridAt(ax.currentTime+SONG.SPB*8,4);  // two bars of no progress
  at(t,()=>{ if(seq!==S.seq||S.lock||S.hinted||S.lastAct!==since||S.sum!==snap) return;
    S.hinted=true; S.hintOn=true;
    const block=S.paid.find(p=>{ const pr={...S.purse}; pr[p.type]++; return solvable(S.price-(snap-p.v),pr); });
    if(block) block.chip.classList.add('hint');
    renderRail(); sayNext('l3-try-different');
  });
}
function clearHint(){ if(!S.hintOn) return; S.hintOn=false; $$('#chips .chip.hint').forEach(c=>c.classList.remove('hint')); renderRail(); }

/* ================= ROUND FLOW ================= */
function show(id){$$('.screen').forEach(s=>s.classList.toggle('on',s.id===id)); S.screen=id;}
function cap(s){return s[0].toUpperCase()+s.slice(1);}
function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function pickItem(first){ if(first) return 'cookie'; const keys=Object.keys(GOODS).filter(k=>k!==S.item); return keys[Math.floor(Math.random()*keys.length)]; }
const priceOf=k=>GOODS[k][S.mode==='lit'?'lit':'std'];
function pickPair(first,max=99){
  // Crew: real Crew prices (Level 4 totals 31–48¢; Level 3 pairs ≤40¢). Littles: Littles prices, totals ≤25¢.
  const cap=S.mode==='lit'?25:max, all=Object.values(PAIRS).filter(p=>priceOf(p.items[0])+priceOf(p.items[1])<=cap);
  if(first){ const f=all.find(p=>p.items.includes('apple')&&p.items.includes('cookie')); if(f) return f; }
  return all[Math.floor(Math.random()*all.length)];
}
function resetTill(){
  S.seq++; clearQ(); S.paid=[]; S.sum=0; S.shown=0; S.pending=0; S.lastReveal=0; S.voiceFree=0; S.hinted=false; S.hintOn=false; S.wrong=null; S.two=false; S.pairKey=null; S.bigShortFlag=false; stopV(); stage.dataset.two='';
  $('#drawer').innerHTML=''; $('#chips').innerHTML=''; $('#till').classList.remove('win','hot'); fx.innerHTML='';
  setLCD(cents(0)); $('#dollar').classList.remove('in');
}
function newRound(first=false){
  resetTill(); S.lock=true; const L=LV(), kind=L.kind;
  stage.dataset.kind=kind; $('#bubble').classList.toggle('shop',kind==='ask');
  setGaps([]);
  if(kind==='ask'){
    S.asks=shuffle(coinOrder().slice()).slice(0,3); S.askIdx=0; S.found=[]; S.price=0;
    setAskBubble(); setLCD(`0/${S.asks.length}`);
  } else if(kind==='two' || (kind==='purse' && S.mode!=='lit' && !first && Math.random()<.5)){
    // two-item order (Level 4; Level 3 Crew uses pairs for its 31–40¢ amounts)
    const pr=pickPair(first, kind==='purse'?40:99); S.two=true; S.pairKey=pr.key; stage.dataset.two='1';
    S.items=pr.items.slice(); const [a,b]=S.items; S.item=a; S.price=priceOf(a)+priceOf(b);
    $('#bubIn').innerHTML=`<div class="bub-two"><img src="${A['good-'+a]}" alt="${a}"><i>+</i><img src="${A['good-'+b]}" alt="${b}"></div>`;
    $('#tagNum').textContent=priceOf(a)+'¢'; $('#tagNum2').textContent=priceOf(b)+'¢';
    if(kind==='purse'){ S.purse=genPurse(S.price); }
  } else if(kind==='change'){
    S.item=pickItem(first); S.itemPrice=GOODS[S.item].std; S.price=100; S.sum=S.itemPrice; S.shown=S.itemPrice;
    $('#bubIn').innerHTML=`<img src="${A['good-'+S.item]}" alt=""><div class="bub-txt"><div class="bn">${GOODS[S.item].say}</div><div class="bp">${S.itemPrice} cents!</div></div>`;
    $('#tagNum').textContent=S.itemPrice+'¢';
  } else {
    S.item=pickItem(first); const g=GOODS[S.item]; S.price=S.mode==='lit'?g.lit:g.std;
    $('#bubIn').innerHTML=`<img src="${A['good-'+S.item]}" alt=""><div class="bub-txt"><div class="bn">${g.say}</div><div class="bp">${S.price} cents!</div></div>`;
    $('#tagNum').textContent=S.price+'¢';
    if(kind==='purse'){ S.purse=genPurse(S.price); }
  }
  updateBadges();
  $('#customer').classList.remove('in'); $('#bubble').classList.remove('in');
  $('#pipN').textContent=S.customer; $$('#pips i').forEach((d,i)=>{d.className= i+1<S.customer?'done': i+1===S.customer?'now':'';});
  $$('.well').forEach(w=>{w.classList.remove('pop'); w.style.visibility='hidden';});
  $('#gap').classList.remove('show'); $('#railMsg').innerHTML='';
  // stage the order on the music: customer on the next bar, bubble 2 beats later, coins one per beat
  const seq=S.seq, b=SONG.SPB, t=nextGrid(4,.15);
  at(t,()=>{ if(seq!==S.seq) return; $('#customer').classList.add('in'); });
  const tb=t+b*2;
  at(tb,()=>{ if(seq!==S.seq) return; $('#bubble').classList.add('in'); $('#tag').classList.remove('swing'); void $('#tag').offsetWidth; $('#tag').classList.add('swing');
    if(S.two){ $('#tag2').classList.remove('swing'); void $('#tag2').offsetWidth; $('#tag2').classList.add('swing'); addGap('Art needed: two-item speech bubble (Arthur) — supplied bubble used'); }
    playV(firstLine(kind),tb);
    renderRail(); });
  S.voiceFree= tb+vlen(firstLine(kind));
  let tc=t+b*4;
  if(kind==='change'){ // she pays with a dollar; the till starts the count-up at the price
    const td=gridAt(S.voiceFree+.3,4); S.voiceFree=td+vlen('heres-a-dollar');
    at(td,()=>{ if(seq!==S.seq) return; $('#dollar').classList.add('in'); clink('quarter'); setLCD('$1.00'); playV('heres-a-dollar',td); addGap('Art needed: $1 bill (placeholder shown)'); });
    const tp=gridAt(S.voiceFree+.04,1); S.voiceFree=tp+vlen('n'+S.itemPrice); S.lastReveal=tp;
    at(tp,()=>{ if(seq!==S.seq) return; setLCD(cents(S.itemPrice)); echo(S.itemPrice+'¢'); playV('n'+S.itemPrice,tp); renderRail(); });
    tc=tp+b*2;
  }
  if(S.two){ // the till shows both prices, then the sum — counted on the beat
    const [a,bb]=S.items, p1=priceOf(a), p2=priceOf(bb);
    const s1=gridAt(Math.max(tb+b*2,S.voiceFree),1); S.voiceFree=s1+vlen('n'+p1);
    const s2=gridAt(S.voiceFree+.04,1); S.voiceFree=s2+vlen('n'+p2);
    const s3=gridAt(S.voiceFree+.04,1); S.voiceFree=s3+vlen('n'+S.price);
    at(s1,()=>{ if(seq!==S.seq) return; setLCD(cents(p1)); echo(p1+'¢'); playV('n'+p1,s1); });
    at(s2,()=>{ if(seq!==S.seq) return; setLCD(`${p1}+${p2}`); echo('+ '+p2+'¢'); playV('n'+p2,s2); });
    at(s3,()=>{ if(seq!==S.seq) return; setLCD(cents(S.price)); echo('= '+S.price+'¢'); playV('n'+S.price,s3); renderRail(); });
    at(s3+b,()=>{ if(seq===S.seq){ setLCD(cents(0)); } });
    tc=s3+b*2;
  }
  $$('.well').forEach((w,i)=>at(tc+b*i,()=>{ if(seq!==S.seq) return; w.style.visibility=''; w.classList.add('pop'); tone(1046.5*Math.pow(2,i*4/12),ax.currentTime,.12,.06,'triangle'); }));
  at(tc+b*coinOrder().length,()=>{ if(seq!==S.seq) return; S.lock=false; showHint(); S.lastAct=ax.currentTime; renderRail(); });
}
function orderClip(){ return 'order-'+S.item+(S.mode==='lit'?'-littles':''); }
function firstLine(kind){ return kind==='ask' ? 'ask-'+S.asks[0] : S.two ? S.pairKey : orderClip(); }
let inviteOn=false, unlockedAt=0;
function showHint(){inviteOn=true; unlockedAt=performance.now();}
function hideHint(){inviteOn=false; $('#tray').classList.remove('invite');}

/* ================= CELEBRATE / CLOSED ================= */
function rcCoin(type,size,label){ const e=document.createElement('div'); e.className='rc'; const d=size*COINS[type].rel;
  e.innerHTML=`<img src="${A['coin-'+type+'-front']}" style="width:${d}px;height:${d}px" alt="">${label}`; return e; }
function opEl(t,cls='op'){ const o=document.createElement('span'); o.className=cls; o.textContent=t; return o; }
function showCelebrate(){
  const kind=LV().kind, r=$('#recipe'); r.innerHTML='';
  const base= curLayout==='landscape' ? stage.clientHeight*.115 : stage.clientWidth*.105;
  const coins=kind==='ask'?S.found.slice():S.paid.map(p=>p.type);
  const fitN= curLayout==='landscape'?7:4; const size= coins.length>fitN ? base*Math.max(.55,fitN/coins.length) : base;
  const parts=[];
  if(kind==='change'){
    const ch=100-S.itemPrice; $('#celHead .big').innerHTML='You made the change!';
    coins.forEach((t,i)=>{ if(i){const o=opEl('+'); r.appendChild(o); parts.push(o);} const e=rcCoin(t,size,`<b>${COINS[t].v}¢</b>`); r.appendChild(e); parts.push(e); });
    const eq=opEl('='); r.appendChild(eq); parts.push(eq);
    const tot=document.createElement('div'); tot.className='rc tot'; tot.innerHTML=`<b>${ch}¢ change</b>`; r.appendChild(tot); parts.push(tot);
    $('#celSub').innerHTML=`${GOODS[S.item].say} for ${S.itemPrice}¢, paid with $1 — counted up to 100¢ with <b>${coins.length} coins</b>.`;
  } else if(kind==='ask'){
    $('#celHead .big').innerHTML='You found them all!';
    coins.forEach(t=>{ const e=rcCoin(t,size,`<b>${t}</b>`); r.appendChild(e); parts.push(e); });
    $('#celSub').innerHTML=`${coins.length} coins, named and found. <b>Great looking!</b>`;
  } else {
    $('#celHead .big').innerHTML=`You made <span>${S.price}</span> cents!`;
    coins.forEach((t,i)=>{ if(i){const o=opEl('+'); r.appendChild(o); parts.push(o);} const e=rcCoin(t,size,`<b>${COINS[t].v}¢</b>`); r.appendChild(e); parts.push(e); });
    const eq=opEl('='); r.appendChild(eq); parts.push(eq);
    const tot=document.createElement('div'); tot.className='rc tot';
    const imgs=(S.two?S.items:[S.item]).map(k=>`<img src="${A['good-'+k]}" style="height:${size*(kind==='two'?.72:1.05)}px;width:auto" alt="">`).join('');
    tot.innerHTML=`<span style="display:flex;gap:.2em">${imgs}</span><b>${S.price}¢</b>`; r.appendChild(tot); parts.push(tot);
    const n=coins.length;
    const what= S.two ? `${GOODS[S.items[0]].say} and ${GOODS[S.items[1]].say.toLowerCase()}` : GOODS[S.item].say;
    let left='';
    if(kind==='purse'){ const l=[]; Object.keys(S.purse).forEach(k=>{for(let i=0;i<S.purse[k];i++) l.push(k);});
      if(l.length) left=`<br>Didn’t need:<span class="left">${l.map(t=>`<img src="${A['coin-'+t+'-front']}" alt="${t}">`).join('')}</span>`; }
    $('#celSub').innerHTML=`${what} — paid with <b>${n} coin${n>1?'s':''}</b>${kind==='purse'?' from the purse':''}. Great counting!${left}`;
  }
  const last=S.customer>=3; $('#celebrate').classList.toggle('last',last);
  $('#nextBtn').lastChild.textContent= S.customer===2 ? 'Last customer' : 'Next customer';
  show('celebrate'); setGaps([]);
  // landscape: keep the recipe on one line and shrink it to fit (Level 5 change and two-item rows can be long)
  r.style.scale=''; if(curLayout==='landscape'){ r.style.flexWrap='nowrap'; r.style.maxWidth='none'; r.style.width='max-content'; r.style.transformOrigin='50% 0';
    const max=stage.clientWidth*.56; if(r.offsetWidth>max) r.style.scale=Math.max(.5,max/r.offsetWidth).toFixed(3); }
  else { r.style.flexWrap=''; r.style.maxWidth=''; r.style.width=''; }
  $('#shout').classList.remove('in'); at(nextGrid(2,.4),()=>$('#shout').classList.add('in'));
  const h=$('#celHead'); h.classList.remove('in'); void h.offsetWidth; h.classList.add('in');
  const seq=S.seq, b=SONG.SPB*(S.mode==='lit'?1:.5), t=nextGrid(1,.3);
  parts.forEach((p,i)=>at(t+i*b,()=>{ if(seq!==S.seq) return; p.classList.add('on'); if(p.classList.contains('rc')&&!p.classList.contains('tot')) tone(1567.98,ax.currentTime,.1,.05,'triangle'); }));
  let endT=t+parts.length*b+.05;
  $('.cel-btns').classList.remove('ready');
  const cel= kind==='ask' ? 'found-all' : kind==='change' ? null : 'made'+S.price;  // Level 5 already said its change + win lines
  if(cel){ const mt=gridAt(endT,1); at(mt,()=>{ if(seq===S.seq) playV(cel,mt); }); endT=mt+vlen(cel); }
  at(endT+.15,()=>{ if(seq===S.seq) $('.cel-btns').classList.add('ready'); });
  if(last){
    const T=gridAt(endT+.9,4);
    at(T-.15,()=>{ if(seq!==S.seq) return; startSong(SONG.OUTRO,{loop:false,when:T,xfade:.06}); });
    at(T,()=>{ if(seq===S.seq) showClosed(); });
  }
}
function sayDayTotal(total,t){  // "Shop's closed! You made" · number · "cents today!", each on the beat
  if(total>100){ addGap(`No number clip for ${total} (numbers stop at 100) — day-total sentence skipped`); return; }
  const seq=S.seq, t2=gridAt(t+vlen('closing-prefix')+.04,1), t3=gridAt(t2+vlen('n'+total)+.04,1);
  playV('closing-prefix',t);
  at(t2,()=>{ if(seq===S.seq) playV('n'+total,t2); });
  at(t3,()=>{ if(seq===S.seq) playV('closing-suffix',t3); });
}
function showClosed(){
  const kind=LV().kind, row=$('#dayRow'); row.innerHTML='';
  const base= curLayout==='landscape' ? stage.clientHeight*.1 : stage.clientWidth*.15;
  const parts=[]; let total=0;
  const head=$('.cp-head');
  setGaps([]); $('.closed-panel').classList.remove('wt'); $('#againBtn').lastChild.textContent='Play again';
  if(kind==='ask'){
    const all=S.sales.flatMap(s=>s.coins); total=all.length;
    head.innerHTML=`<span class="cp-kick">Shop’s closed!</span><div class="cp-big">You found <span id="dayTot">…</span> coins!</div>`;
    all.forEach(t=>{ const e=rcCoin(t,base*.75,''); row.appendChild(e); parts.push(e); });
  } else {
    head.innerHTML=`<span class="cp-kick">Shop’s closed!</span><div class="cp-big">You made <span id="dayTot">…</span>¢ today!</div>`;
    S.sales.forEach((x,i)=>{
      if(i){const o=opEl('+'); row.appendChild(o); parts.push(o);}
      const items=x.items||[x.item];
      const e=document.createElement('div'); e.className='rc';
      e.innerHTML=`<span style="display:flex;gap:.15em">${items.map(k=>`<img src="${A['good-'+k]}" style="height:${base*(items.length>1?.8:1)}px;width:auto" alt="">`).join('')}</span><b>${x.price}¢</b>`;
      row.appendChild(e); parts.push(e); total+=x.price;
    });
    const eq=opEl('='); row.appendChild(eq); parts.push(eq);
    const tot=document.createElement('div'); tot.className='rc tot'; tot.innerHTML=`<b style="font-size:1.5em">${total}¢</b>`; row.appendChild(tot); parts.push(tot);
  }
  show('closed');
  host.dispatchEvent(new CustomEvent('game-finish',{detail:{level:S.level,mode:S.mode,customers:S.sales.length,total:kind==='ask'?null:total,coins:kind==='ask'?total:null},bubbles:true,composed:true}));
  const seq=S.seq, b=SONG.SPB*(parts.length>6?.5:1), t=nextGrid(1,.5);
  parts.forEach((p,i)=>at(t+i*b,()=>{ if(seq!==S.seq) return; p.classList.add('on'); }));
  const tt=t+(parts.length-1)*b;
  at(tt,()=>{ if(seq!==S.seq) return; const d=$('#dayTot'); if(d) d.textContent=total; ding(ax.currentTime);
    if(kind==='ask') playV(total===9?'found-9':'n'+total,tt); else sayDayTotal(total,tt); });
}
function newSession(){ S.customer=1; S.sales=[]; S.round=0; }
async function startLevel(){
  if(!ready) return;
  if(!SB[LV().song]){ const b=$('#playBtn'); b.disabled=true; await loadSong(LV().song); updatePlayBtn(); if(!alive) return; }
  S.seq++; clearQ(); stopV();
  useSong(LV().song); startSong(0);
  newSession(); show('play'); buildTray(); newRound(true);
}
$('#playBtn').onclick=async()=>{ if(!ready) return; try{ await ax.resume(); }catch(e){} hushPage(); startLevel(); };
$('#nextBtn').onclick=()=>{ S.round++; S.customer++; show('play'); newRound(false); };
$('#againBtn').onclick=()=>startLevel();
function toTitle(){ S.seq++; clearQ(); stopV(); stopSong(1); show('title'); newSession(); setGaps(titleGaps()); }
$('#home2Btn').onclick=toTitle; $('#homeBtn').onclick=toTitle;

/* ================= FRAME LOOP ================= */
let lastBeat=-1;
function frame(){
  if(ax){
    const now=ax.currentTime;
    while(Q.length&&Q[0].t<=now+.012){const e=Q.shift(); try{e.fn();}catch(err){console.error(err);}}
    const p=songPos();
    if(p>=0){
      const bp=(p-SONG.BEAT0)/SONG.SPB, ph=bp-Math.floor(bp), beat=Math.floor(bp);
      stage.style.setProperty('--bobA',Math.exp(-ph*5).toFixed(3));
      const ph2=(bp/2)-Math.floor(bp/2); stage.style.setProperty('--bobB',Math.exp(-ph2*4).toFixed(3));
      const c=cueAt(p), hook=!!c[2];
      if(S.mode!=='lit') stage.classList.toggle('showvals',hook&&LV().kind!=='ask');
      if(beat!==lastBeat){lastBeat=beat;
        if(hook&&S.screen==='play'&&LV().kind!=='ask'){$$('.well').forEach(w=>{w.classList.add('beat'); setTimeout(()=>w.classList.remove('beat'),140);});}
        if(inviteOn&&S.screen==='play'&&!S.lock&&S.paid.length===0&&beat%8===0&&performance.now()-unlockedAt>2500){const t=$('#tray'); t.classList.remove('invite'); void t.offsetWidth; t.classList.add('invite');}
      }
    } else { stage.style.setProperty('--bobA',0); stage.style.setProperty('--bobB',0); }
  }
  if(alive) requestAnimationFrame(frame);
}


/* ================= HOST: saved choices, page audio, leaving ================= */
function loadPrefs(){ try{ const p=JSON.parse(localStorage.getItem(SAVE_KEY))||{}; if(p.mode==='std'||p.mode==='lit') S.mode=p.mode; if(LEVELS[p.level]&&!(LEVELS[p.level].crewOnly&&S.mode==='lit')) S.level=+p.level; }catch(e){} }
function savePrefs(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify({mode:S.mode,level:S.level})); }catch(e){} }
let playingNow=false;
function emitAudio(on){
  if(playingNow===on) return; playingNow=on;
  host.dispatchEvent(new CustomEvent('game-audio',{detail:{playing:on},bubbles:true,composed:true}));
  if(on){ window.dispatchEvent(new CustomEvent('tm-media-play',{detail:{el:null,source:'coin-crew-market'}})); hushPage(); }
}
function hushPage(){  // pause any other audio on the page (site music player included) while the game plays
  const media=[]; const walk=r=>{ for(const el of r.querySelectorAll('*')){ if(el instanceof HTMLMediaElement) media.push(el); if(el.shadowRoot&&el!==host) walk(el.shadowRoot); } };
  try{ walk(document); }catch(e){}
  media.forEach(m=>{ if(!m.paused) m.pause(); });
}
const exitBtn=$('.exitbtn');
if(exitBtn) exitBtn.onclick=()=>{ toTitle(); host.dispatchEvent(new CustomEvent('game-exit',{bubbles:true,composed:true})); };
const onVis=()=>{ if(!ax) return; if(document.hidden) ax.suspend().catch(()=>{}); else if(S.screen!=='title') ax.resume().catch(()=>{}); };
document.addEventListener('visibilitychange',onVis);
$('#dollar').onclick=()=>$('#dollar').classList.toggle('back');  // tap the dollar to see the back

/* ================= BOOT ================= */
$$("[data-a]").forEach(i=>i.src=A[i.dataset.a]);
stage.dataset.kind='amount';
loadPrefs(); setMode(S.mode); buildTray(); fit(); setLevel(S.level,{restart:false}); requestAnimationFrame(frame);
initAudio().catch(err=>{console.error(err); ready=!!ax; const b=$('#playBtn'); b.disabled=false; b.querySelector('span').textContent=ax?'Let’s shop! (no sound)':'Sound unavailable';});

  return {
    destroy(){ alive=false; S.seq++; clearQ(); try{ stopV(); if(src){ src.stop(); src=null; } }catch(e){} emitAudio(false); ro.disconnect();
      document.removeEventListener('visibilitychange',onVis); if(ax) ax.close().catch(()=>{}); },
    get debug(){ return {S,songPos,COINS,VB,SB,LEVELS,setLevel,setMode,genPurse,solvable,startLevel,get SONG(){return SONG;},get ax(){return ax;},Q}; }
  };
}

const fontsLoaded = new Set();
function loadFonts(base) {
  // @font-face inside a shadow root is ignored by browsers, so the fonts are added to the page with the FontFace API
  if (typeof FontFace === 'undefined') return;
  for (const [weight, file] of [[700, 'lato-700.woff2'], [900, 'lato-900.woff2']]) {
    const url = new URL(`fonts/${file}`, base).href;
    if (fontsLoaded.has(url)) continue;
    fontsLoaded.add(url);
    const f = new FontFace('Lato', `url(${url}) format("woff2")`, { weight: String(weight), display: 'swap' });
    f.load().then((ff) => document.fonts.add(ff)).catch(() => {});
  }
}

class CoinCrewMarket extends HTMLElement {
  constructor() { super(); this.shadow = this.attachShadow({ mode: 'open' }); }
  async connectedCallback() {
    if (this.api || this._booting) return;
    this._booting = true;
    const base = new URL(this.getAttribute('data-url') || './', SCRIPT_URL || location.href);
    loadFonts(base);
    const exit = this.getAttribute('exit-label');
    this.shadow.innerHTML = `<style>${CSS}</style>${MARKUP.replace('%%EXIT%%', exit ? `<button class="exitbtn" aria-label="${esc(exit)}">${BACK_ICON}</button>` : '')}`;
    let songs = null; let voice = null;
    try {
      [songs, voice] = await Promise.all([
        fetch(new URL('songs.json', base)).then((r) => r.json()),
        fetch(new URL('voice/voice.json', base)).then((r) => r.json()),
      ]);
    } catch (e) { console.error('coin-crew-market: could not load songs.json / voice.json', e); }
    this._booting = false;
    if (!this.isConnected || !songs) { if (!songs) { const b = this.shadow.querySelector('#playBtn span'); if (b) b.textContent = 'Could not load'; } return; }
    this.api = boot(this, this.shadow, base, { songs, voice: voice || { clips: {} } });
    this.ready = true;
  }
  disconnectedCallback() {
    if (this.api) { this.api.destroy(); this.api = null; this.ready = false; this.shadow.innerHTML = ''; }
  }
  get __ccm() { return this.api?.debug; }
}
if (!customElements.get('coin-crew-market')) customElements.define('coin-crew-market', CoinCrewMarket);
})();

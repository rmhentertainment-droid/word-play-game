# Tots Mots web games

This `games/` folder holds every web game for totsmots.com, each in its own folder: The Word Play (this folder's top level), Clean Up Crew, Scrub Squad, Coin Crew Market, Match It!, All Through The Town, plus the games grid in `games/games/`. Until 2026-12-11 the folder was called `word-play-game`; the live site keeps that name in its address (`.../word-play-game/`), so links on totsmots.com did not change.

## The Word Play (game)

The falling-letter word game for totsmots.com, built as one custom element: `<word-play-game>`.
It is plain JavaScript with no build step, so the folder can be copied into the Wix site's code as is.

## Try it on this PC

From the `tots-mots-app` folder in Command Prompt:

```
node games\tools\serve.mjs
```

Then open http://localhost:5178. Keyboard: arrows move, Up turns, Space drops, 1-3 switch letters, Tab picks a block in a group, C for a clue, Esc pauses.
To test endings quickly, add `song-seconds="30"` to the `<word-play-game>` tag in `index.html` (this skips the music).

## Files you can edit without touching code

| File | What it holds |
| --- | --- |
| `data/words.txt` | The kid-safe word list. Only these words clear. |
| `data/blocklist.txt` | Words that never clear, even if added to the list by mistake. |
| `data/config.json` | Speeds, minimum word length, case line height per mode, points, letter odds, detective tips. |
| `data/levels.json` | The 23 cases: track title, song link, length, background, magnifier score thresholds. |

`levels.json` is built from the Wix Songs collection (album "The Word Play"), so track titles are never typed by hand. To refresh it after changing songs in Wix:

```
node games\tools\pull-tracks.mjs
```

Word-rule checks: `node games\tools\test-logic.mjs`

## Live copy (GitHub Pages)

- Repository: https://github.com/rmhentertainment-droid/word-play-game (only this folder; the repo kept its old name)
- Play it: https://rmhentertainment-droid.github.io/word-play-game/
- Game file for the Wix Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/word-play-game.js`

After saving (committing) a change in this project, send the new version up (from the `tots-mots-app` folder). It goes live a minute later:

```
node games\tools\publish.mjs
```

It sends only committed files from `games/`. `node games\tools\publish.mjs --check` only says whether anything is waiting. (Do not use the old `git subtree push`: after the rename it would be refused.)

## Games section (Kids mode › Games)

`games/` holds `<tots-games>`: the games grid, search, category chips, Keep playing card and each game's details page. Edit `games/games.json` to add games, covers, badges, screenshots or to change `playUrl` (the Wix page that holds the game).
- Custom Element link: `https://rmhentertainment-droid.github.io/word-play-game/games/tots-games.js`, tag name `tots-games`
- Test page: https://rmhentertainment-droid.github.io/word-play-game/games/
- The game understands `?case=N` (open the case files on that case) and `?screen=cases`.

## Hooking it into Wix (phase 4)

- Music player: the game pauses any other audio on the page (including inside the floating music player) when a case starts, and keeps it paused. `wix/the-word-play-page.js` is the Velo page code that also hides the player during a case; check the two element IDs at its top.

- Velo sets attributes `member-id`, `logged-in` and `progress` (the member's saved progress as JSON).
- The game fires `progress-change` (save `detail.progress` to the WordPlayProgress collection for members; guests are saved on the device automatically) and `game-audio` (`detail.playing`: hide or pause the site music player while true).

## Clean Up Crew (game)

`clean-up-crew/` holds `<clean-up-crew>`, the song-timed sorting game: drag toys into the right bins before
"Clean Up Crew (We Got This)" ends. Plain JavaScript, no build step, same as The Word Play.

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/clean-up-crew/
  (`?seconds=30` = a 30-second round with no music, `?classroom` = open the Classroom timer).
- Live copy: https://rmhentertainment-droid.github.io/word-play-game/clean-up-crew/
  Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/clean-up-crew/clean-up-crew.js`, tag `clean-up-crew`
- The song (title, audio link, length) is `clean-up-crew/song.json`, pulled from the Wix Songs collection:
  `node games\tools\pull-song.mjs`. Never type the title by hand.
- Art: the toys, bins, robot, rhino and leopard are drawn in code (`clean-up-crew/art.js`) as stand-ins. To use real art,
  put a transparent PNG/WebP in `clean-up-crew/art/` and list it in `clean-up-crew/art/art.json` by name
  (names are listed there). Games grid cover and banner: `clean-up-crew/promo/` (`cover.html` is their source).
- Saved on the device (localStorage `cleanupcrew-v1`): the Captain badge, best stars, the class streak, grown-up settings.
- Games grid: live since 2026-11-25 (Ryan signed off). A new game can use `"status": "review"` so everyone still sees "Coming soon";
  add `?preview` to the page address to play it from the grid, then `"live"` once signed off.
- Wix page (optional, for a standalone /clean-up-crew page): `wix/clean-up-crew-page.js`.

## Scrub Squad (game)

`scrub-squad/` holds `<scrub-squad>`, the "No Germs" handwashing game (ages 3–8): germs creep onto two big hands
(palm side + back of hand) and the player rubs them off zone by zone while the song plays. Plain JavaScript, no build step.

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/scrub-squad/
  (`?seconds=40` = a silent 40-second round, `?littles=chorus` = Littles fade out at the end of a chorus, `?sign` = the
  "Be clean, be healthy, be a hero" sign on the celebration screen, `?shot=play|finish` = screenshot setups).
- Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/scrub-squad/scrub-squad.js`, tag `scrub-squad`
  (attributes `littles-ending="chorus"` and `hero-sign` switch on the two options above).
- The song record (title, audio link) is `scrub-squad/song.json`, pulled from the Wix Songs collection:
  `node games\tools\pull-song.mjs scrub-squad`. Never type the title by hand. The same file holds the section
  markers (`sections`, `loopFrom`, `loopAt`, `bpm`, `firstBeat`); pulling the song again keeps them.
- Rules that must not change: scrubbing never changes the skin colour; every zone needs its full time (2.0 s, Littles 2.6 s)
  however fast you rub; half-done zones un-clean and germs come back; the song is never cut (it jumps back to chorus 2 when time runs out).
- Fonts (Lilita One, Lato; OFL) and the title art are served from this folder, so the game makes no requests to other sites
  except the song itself. Saved on the device (localStorage `scrubsquad-v1`): the Standard/Littles choice and the hands.
- Games grid: live since 2026-11-25 (Ryan approved). Open items still his call: Littles ending, hero sign, section times, lighter MP3.
  Cover and banner: `scrub-squad/promo/` (`cover.html` is their source).

## Coin Crew Market (game)

`coin-crew-market/` holds `<coin-crew-market>`, the money game (ages 3–8): customers come to the market stall, the player
drags real coins into the till and Miss Tot counts them on the beat. Three customers, then the song's ending and
"Shop's closed!". Plain JavaScript, no build step. Approved by Ryan from mockup v5 (2026-11-28).

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/coin-crew-market/ (`?kids` adds the Kids-mode back button).
- Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/coin-crew-market/coin-crew-market.js`, tag `coin-crew-market`.
- Levels and songs: 1 Name that coin and 3 Limited purse play Countin With The Crew, Pt. 1; 2 Make the amount and
  4 Two items play Pt. 2; 5 Change for a dollar (The Crew only) plays Pt. 3. Modes: The Crew (5–8) and Littles (3–5:
  no quarters, Littles prices, counting every half bar, coin values always shown).
- The song records are `coin-crew-market/songs.json`, pulled from the Wix Songs collection:
  `node games\tools\pull-song.mjs coin-crew-market`. Never type a title by hand. The same file holds each song's
  beat grid (`bpm`, `firstBeat`, `firstBar`), loop (`loopFrom`, `loopAt`) and `outro`; pulling again keeps them.
  The game streams each song from its Wix link (about 18–31 MB WAVs). Song files are not kept in this public repo (Ryan, 2026-11-28); the grid matches the WAVs to the sample.
- Miss Tot: `voice/<game key>.mp3` (295 lines). `voice/voice.json` holds each line's speech onset (the line starts that much
  early so its first syllable lands on the beat) and its level-match gain, from the timing manifest.
- Rules that must not change: the mechanic is the lesson; the song is the clock; no fail states (a coin that isn't the one asked
  for is named and slides home; extra coins are tapped back); every count lands on the beat and never talks over the last one.
- Art (Arthur) is in `art/`, including the $1 bill front and back (tap the bill to flip it) and the Counting Coins single art
  on the "Cha-ching" card. Fonts: Lato 700/900 (OFL). Saved on the device (localStorage `coincrewmarket-v1`): the Crew/Littles choice and level. A first visit starts on Level 1 (Ryan, 2026-11-28).
- The coin/ding sound effects are made in code; Ryan is keeping these stand-ins (2026-11-28). There is no song artwork on the title chip.
- The $1 bill art: Arthur's corrected front and back (2026-11-28), cropped to the bill and resized to 900 px WebP. The two sides are shaped differently (about 3.1:1 and 1.9:1).
- Games grid: live since 2026-11-28 (Ryan approved).
  Cover and banner: `coin-crew-market/promo/` (`cover.html` is their source).

## Match It! (game)

`match-it/` holds `<match-it>`, the matching game template (ages 3–8, PreK–2nd). One engine; each song is a **face** with its own
art, Miss Tot clips and content bank. Built from JC's brief and the mockup Ryan approved on 2026-11-30. Plain JavaScript, no build step.

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/match-it/
  (`?kids` = the Kids-mode back button, `?all` = also show faces that are off, with placeholders,
  `?shot=board|win&face=&rung=&round=` = open straight on a board or the win screen, for screenshots).
- Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/match-it/match-it.js`, tag `match-it`.
- Everything a face needs is data: `match-it/faces.json` (rungs, timing, faces: bank, words, images, colours + shapes, voice clips,
  rounds per rung). Adding a face = an entry there + its files + its song in `songs.json`; no engine code. A face that needs anything
  beyond pair-matching is a new template (take it to Ryan).
- Songs: `match-it/songs.json`, one record per face from the Wix Songs collection: `node games\tools\pull-song.mjs match-it`
  (add the face's songKey to `MULTI['match-it']` in pull-song.mjs first). Never type a title by hand. Streamed from Wix; no song files in this repo.
- Faces: **Same Same Different** (The Word Play) is on. **What Color Is It?** (Littles) is built but `"enabled": false`: it needs its album art
  (`key_art`), card back (`card_back`, e.g. `{"style": "image", "image": "art/face2/card-back.webp"}`) and song from the Littles release.
  A face also stays hidden while any of those three is missing, so kids never see a placeholder. Ryan decides when it goes on.
- Rules that must not change: no clock, counter, score or fail state; a memory miss flips back after 1.1 s, an open-face miss wiggles and
  keeps the first pick; the song plays only from Play the song and on the win screen (after Miss Tot's line ends); every Face 2 colour
  tile carries its shape; Miss Tot only, no text-to-speech.
- Art: Arthur's 8 objects trimmed and padded to 480 px squares (`art/face1/`), the card-back question mark (from his colouring sheet),
  The Word Play cover, the Same Same Different title banner. Fonts: Lato 700/900 (OFL, served here); Luckiest Guy loads from Google Fonts.
- Saved on the device (localStorage `matchit-v1`): the last song, level and round picked.
- Games grid: live since 2026-11-30 (Ryan approved).
  Cover and banner: `match-it/promo/` (`cover.html` is their source; render commands are in it).

## All Through The Town (game)

`all-through-the-town/` holds `<all-through-the-town>`, the Wheels On The Bus game (ages 3–5). Built from the Cody build brief
(2026-12-11). Five levels, one per take of the song, plus the Bus Garage coloring reward. Plain JavaScript, no build step.
Made for a tablet in landscape (a 1194×834 stage, scaled to fit); works with a mouse.

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/all-through-the-town/?local
  (`?local` = play Parts 4–7 from `songs-local/` on this PC; `?kids` = the Kids-mode back button; `?unlock` = every level open;
  `?level=N&mode=lit|std` = jump to a level; `?garage` = open the Garage; `?fast` = short listening parts; `?debug` = test hooks).
- Custom Element: `https://rmhentertainment-droid.github.io/games/all-through-the-town/all-through-the-town.js`, tag `all-through-the-town`.
- Levels: 1 Make It Go (Part 2), 2 Find It (Part 6), 3 Bus Ride Order (Part 5), 4 Remember the Ride (Part 3), 5 Drive the Route (Part 4).
  Littles = taps only, no fail states (the song waits for the child). Standard = the verse gestures (circle the wheels, pull the
  doors apart, drag riders back, tap kids to sit, rock the baby, hold for shh). Everything about levels is in `data/levels.json`;
  song section times are in `data/song-maps.json`; Miss Tot's lines and bubble text are `data/miss-tot-script.csv` (100 lines, `voice/`).
- Songs: `songs.json`. Parts 2 and 3 are the released takes and come from the Wix Songs collection
  (`node games\tools\pull-song.mjs all-through-the-town`); never type a title by hand. **Parts 4, 5, 6 and 7 are unreleased (Part 7 = the Bus Garage loop)**
  and have no Songs record: Ryan uploaded them to the Tots Mots site's Wix Media Manager (2026-12-11) and their links are in
  `songs.json`. `songs-local/` holds the same files for `?local` testing (kept out of git; song files never go in this public repo).
  If a link ever fails, that level still runs on the game's own clock, just without music.
- Bus Garage: `garage/coloring-bus.png` (line art), `garage/regions.png` (region number per pixel in the red channel; 0 = line,
  255 = outside) and `garage/pieces.json` (6 pieces, which level opens each, the label spot). Paint is multiplied over the line art.
  "Drive my bus!" opens Level 5 with the painted bus. The horn is a Garage-only toy.
- Saved (localStorage `allthroughthetown-v1`): stars per level per mode, Garage paint, mode and mute. The game fires
  `progress-change` with the save and reads a `progress` attribute (the newer copy wins), so the site can keep it in member data:
  that site-side wiring is not done yet.
- Rules that must not change: real verses only (no wipers); horn only in the Garage; no reading needed; no fail states for Littles;
  Arthur's art only; "standards-mapped", never "approved"; no song titles on kid-facing screens.
- Art: Arthur's pack, cut out and saved as WebP (no PNG fallback). Fonts: Fredoka and Nunito from Google Fonts.
- Games grid: live since 2026-12-11 (Ryan signed off). Cover and banner: `all-through-the-town/promo/`.

## Put It Together (game)

`put-it-together/` holds `<put-it-together>`, the picture-puzzle game (ages 3–8). Built from the mockup Ryan approved and sent live on 2026-12-14
(`mockups/put-it-together/`, with its NOTES.md). The game is `play.html`; `put-it-together.js` shows it full size in a frame and turns its
"leave" message into `game-exit` for Kids mode. Plain JavaScript, no build step. Made for a 1194×834 landscape stage, scaled to fit.

- Try it: `node games\tools\serve.mjs`, then http://localhost:5178/put-it-together/ (`play.html?review` = the review bar for testing).
- Custom Element: `https://rmhentertainment-droid.github.io/word-play-game/put-it-together/put-it-together.js`, tag `put-it-together`.
- Pictures: every album and single cover in the Wix Songs collection, listed in `art.json` (`node mockups\put-it-together\tools\pull-art.mjs`,
  then copy `art.json` here). Covers load from Wix. 6 levels: 4, 6, 9, 12, 16, 25 pieces; 12+ is the free-form table.
- Songs: `songs.json` from the Wix Songs collection (`node games\tools\pull-song.mjs put-it-together`, then copy it here). They stream from Wix and
  alternate with each new puzzle. Barry's light MP3s are not in this public repo (song files never go here); to use them, upload them to the Wix
  Media Manager and put their links in `songs.json`.
- Assets (Barry/Arthur pack, Dec 14), web-sized: `assets/art/` (title lettering, word pictures, game card), `assets/voice/` (22 Miss Tot lines),
  `assets/audio/` (7 sound effects). Cover and banner: `promo/` (made from Arthur's game card and title art).
- Hint is press-and-hold; the board is blank otherwise. Pieces that fit join anywhere and move as a group. No timer, score or fail state.
- Games grid: live since 2026-12-14 (Ryan). `playUrl` points at the game on GitHub Pages because there is no Put It Together page on the Wix site.

## What Color Is It? Balloon Pop (game)

`<balloon-pop>` in `balloon-pop/`, built Dec 15, 2026 from the approved mockup (`mockups/balloon-pop/`, see its NOTES.md). Same setup as Put It Together: `balloon-pop.js` shows `play.html` in a frame and turns its "leave" message into the `game-exit` event for Kids mode.

- Listed in `games/games.json` as `"live"` with a NEW badge (Ryan, Dec 15). Online it has no music until the songs are in the Wix Songs collection; the title says "Preview · song coming soon" meanwhile.
- Art: web-sized WebP copies of Arthur's PNGs (about 1 MB instead of 15 MB; masters stay in the mockup folder). Cover and banner in `promo/` are made from his title art, background and game card.
- Voice and sound: Miss Tot's 20 lines and 4 sound effects in `assets/`. The pop sound is made in code.
- Songs: never in this public repo. Once "What Color Is It?" and its Rainbow Round Remix are in the Wix Songs collection, add their songKeys to `MULTI` in `tools/pull-song.mjs` and run `node games\tools\pull-song.mjs balloon-pop` to fill `songs.json`. Until then the game uses `balloon-pop/songs-local/` (this PC only, ignored by git); online it plays without music and the title says "song coming soon".
- Review bar: add `?review` to `play.html`.

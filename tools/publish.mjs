// Puts the games live: sends the saved (committed) contents of the games folder to the public repo
// rmhentertainment-droid/word-play-game, which GitHub Pages serves a minute later.
// Run from the tots-mots-app folder in Command Prompt:
//   node games\tools\publish.mjs            (publish)
//   node games\tools\publish.mjs --check    (only say whether there is anything new to publish)
// Only committed files go up, and only what is inside games/ (songs-local/ is ignored by git, so song files never go).
// Why not "git subtree push": the folder was renamed from word-play-game to games, and subtree push would rebuild the
// history and be refused. This adds one new commit on top of the live history instead.
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const REMOTE = 'game';
const BRANCH = 'main';

if (git('status', '--porcelain', '--', 'games')) {
  console.log('Note: some changes in the games folder are not saved (committed) yet. Only saved changes are published.');
}
git('fetch', '-q', REMOTE, BRANCH);
const live = git('rev-parse', 'FETCH_HEAD');
const tree = git('rev-parse', 'HEAD:games');
if (tree === git('rev-parse', `${live}^{tree}`)) {
  console.log('The live games site is already up to date. Nothing to publish.');
  process.exit(0);
}
if (process.argv.includes('--check')) {
  console.log('There are saved changes that are not live yet.');
  process.exit(0);
}
const message = git('log', '-1', '--format=%B', 'HEAD');
const commit = execFileSync('git', ['commit-tree', tree, '-p', live, '-F', '-'], { input: message, encoding: 'utf8' }).trim();
execFileSync('git', ['push', REMOTE, `${commit}:refs/heads/${BRANCH}`], { stdio: 'inherit' });
console.log('Published. The games site updates in about a minute: https://rmhentertainment-droid.github.io/word-play-game/');

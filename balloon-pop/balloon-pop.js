// <balloon-pop>: What Color Is It? Balloon Pop, the color game for totsmots.com (Kids mode › Games).
// The game itself is play.html in this folder; this element shows it full size in a frame and passes its
// "leave" message on as the game-exit event Kids mode listens for.
// Attributes: exit-label (set by Kids mode: shows a back button on the title screen and in the grown-up panel).
// Events: game-exit (the child or a grown-up left the game).
const SCRIPT_URL = document.currentScript && document.currentScript.src;

class BalloonPop extends HTMLElement {
  connectedCallback() {
    if (this._frame) return;
    const base = this.getAttribute('data-url') || (SCRIPT_URL ? new URL('./', SCRIPT_URL).href : new URL('./', location.href).href);
    const src = new URL('play.html', base);
    const exit = this.getAttribute('exit-label');
    if (exit) src.searchParams.set('exit', exit);
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>:host{display:block;position:relative;width:100%;height:100%;min-height:100vh;min-height:100dvh;background:#0B2530}' +
      'iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}</style>';
    const f = document.createElement('iframe');
    f.src = src.href;
    f.title = 'What Color Is It? Balloon Pop';
    f.allow = 'autoplay; fullscreen';
    root.appendChild(f);
    this._frame = f;
    this._onMsg = (e) => {
      if (e.source !== f.contentWindow || !e.data || e.data.bp !== 'exit') return;
      this.dispatchEvent(new CustomEvent('game-exit', { bubbles: true, composed: true }));
    };
    window.addEventListener('message', this._onMsg);
  }
  disconnectedCallback() {
    // leaving Kids mode removes the frame, which stops the song and Miss Tot
    window.removeEventListener('message', this._onMsg);
    if (this._frame) { this._frame.src = 'about:blank'; this._frame.remove(); this._frame = null; }
    if (this.shadowRoot) this.shadowRoot.innerHTML = '';
  }
}
if (!customElements.get('balloon-pop')) customElements.define('balloon-pop', BalloonPop);

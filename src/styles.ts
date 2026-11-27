export const TRANSCRIPT_CSS = `
:root {
  color-scheme: light;
  --bg: #ffffff;
  --surface: #f2f3f5;
  --surface-strong: #e3e5e8;
  --text: #2e3338;
  --muted: #5c6269;
  --faint: #747f8d;
  --link: #0068e0;
  --mention-bg: #dbe0ff;
  --mention-text: #3846a3;
  --border: #d6d9dc;
  --code: #e8eaed;
  --shadow: rgba(0, 0, 0, 0.12);
}
[data-theme="dark"] {
  color-scheme: dark;
  --bg: #313338;
  --surface: #2b2d31;
  --surface-strong: #1e1f22;
  --text: #dbdee1;
  --muted: #b5bac1;
  --faint: #949ba4;
  --link: #00a8fc;
  --mention-bg: #414675;
  --mention-text: #c9cdfb;
  --border: #3f4147;
  --code: #1e1f22;
  --shadow: rgba(0, 0, 0, 0.32);
}
@media (prefers-color-scheme: dark) {
  [data-theme="auto"] {
    color-scheme: dark;
    --bg: #313338; --surface: #2b2d31; --surface-strong: #1e1f22; --text: #dbdee1;
    --muted: #b5bac1; --faint: #949ba4; --link: #00a8fc; --mention-bg: #414675;
    --mention-text: #c9cdfb; --border: #3f4147; --code: #1e1f22; --shadow: rgba(0,0,0,.32);
  }
}
* { box-sizing: border-box; }
html { background: var(--surface-strong); font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 16px; letter-spacing: 0; }
body { margin: 0; color: var(--text); background: var(--bg); line-height: 1.45; }
a { color: var(--link); text-decoration: none; }
a:hover { text-decoration: underline; }
a:focus-visible, [tabindex]:focus-visible { outline: 2px solid #00a8fc; outline-offset: 2px; }
.transcript-header { background: var(--surface-strong); border-bottom: 1px solid var(--border); padding: 28px max(24px, calc((100vw - 1040px) / 2)); }
.channel-context { color: var(--muted); font-size: .875rem; margin-bottom: 5px; }
.transcript-header h1 { margin: 0; font-size: 1.6rem; line-height: 1.25; overflow-wrap: anywhere; }
.transcript-description { margin: 8px 0 0; color: var(--muted); max-width: 72ch; white-space: pre-wrap; }
.transcript-meta { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 14px; color: var(--faint); font-size: .8rem; }
.transcript { max-width: 1040px; margin: 0 auto; padding: 20px 16px 48px; min-height: 65vh; }
.empty-state { border: 1px dashed var(--border); padding: 32px; text-align: center; color: var(--muted); }
.message { position: relative; padding: 10px 8px; border-radius: 4px; scroll-margin-top: 12px; }
.message:hover { background: color-mix(in srgb, var(--surface) 55%, transparent); }
.message-grid { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 12px; }
.avatar { width: 40px; height: 40px; border-radius: 50%; overflow: hidden; background: #5865f2; color: white; display: grid; place-items: center; font-size: .78rem; font-weight: 700; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.message-main { min-width: 0; }
.message-header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 7px; min-height: 22px; }
.author { color: var(--text); }
.username, .message-header time, .edited { color: var(--faint); font-size: .75rem; }
.badge { padding: 1px 4px; border-radius: 3px; color: white; background: #5865f2; font-size: .6rem; line-height: 1.4; font-weight: 700; }
.badge.webhook { background: #248046; }
.message-flag { color: var(--muted); border: 1px solid var(--border); border-radius: 3px; padding: 0 4px; font-size: .65rem; }
.reply { display: flex; align-items: center; gap: 8px; margin: 0 0 3px 56px; color: var(--muted); font-size: .78rem; min-width: 0; }
.reply a, .reply > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
.reply-line { width: 30px; height: 11px; border-left: 2px solid var(--faint); border-top: 2px solid var(--faint); border-radius: 7px 0 0; flex: none; }
.markdown { overflow-wrap: anywhere; }
.markdown p { margin: 0; white-space: normal; }
.markdown p + p { margin-top: 8px; }
.markdown h3, .markdown h4, .markdown h5 { margin: 8px 0 3px; line-height: 1.3; }
.markdown h3 { font-size: 1.25rem; } .markdown h4 { font-size: 1.1rem; } .markdown h5 { font-size: 1rem; }
.markdown ul, .markdown ol { margin: 4px 0; padding-left: 26px; }
.markdown blockquote { margin: 4px 0; padding-left: 10px; border-left: 3px solid var(--faint); color: var(--muted); }
.markdown code { background: var(--code); border: 1px solid var(--border); border-radius: 3px; padding: 1px 4px; font: .875em ui-monospace, SFMono-Regular, Consolas, monospace; }
.markdown pre { margin: 6px 0; padding: 10px 12px; border: 1px solid var(--border); border-radius: 4px; background: var(--code); overflow-x: auto; }
.markdown pre code { padding: 0; border: 0; background: transparent; white-space: pre; }
.mention, .discord-timestamp { display: inline; padding: 0 2px; border-radius: 3px; background: var(--mention-bg); color: var(--mention-text); }
.custom-emoji { display: inline-block; width: 1.3em; height: 1.3em; vertical-align: -.25em; object-fit: contain; }
.spoiler-text { border-radius: 3px; padding: 0 2px; background: var(--text); color: transparent; cursor: help; }
.spoiler-text:hover, .spoiler-text:focus { color: var(--bg); }
.system-content { color: var(--muted); font-style: italic; margin: 2px 0; }
.attachments, .embeds, .components { display: grid; gap: 8px; margin-top: 7px; justify-items: start; }
.attachment { margin: 0; max-width: min(100%, 560px); }
.attachment img, .attachment video { display: block; max-width: 100%; max-height: 480px; width: auto; height: auto; border-radius: 4px; background: var(--surface-strong); }
.attachment audio { display: block; width: min(100%, 420px); margin-top: 4px; }
figcaption { color: var(--muted); font-size: .75rem; margin-top: 3px; }
.file-card { display: flex; align-items: center; gap: 10px; width: min(100%, 430px); min-height: 58px; padding: 10px; border: 1px solid var(--border); border-radius: 4px; background: var(--surface); color: var(--text); }
.file-card:hover { text-decoration: none; border-color: var(--faint); }
.file-card > span:last-child { display: grid; min-width: 0; }
.file-card strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file-card small { color: var(--muted); }
.file-icon { width: 36px; height: 36px; flex: none; display: grid; place-items: center; border-radius: 4px; background: var(--surface-strong); color: var(--link); font-size: .7rem; font-weight: 700; }
.unavailable { color: var(--muted); }
.embed { display: grid; grid-template-columns: minmax(0, auto) auto; max-width: min(100%, 560px); padding: 10px 12px; border-left: 4px solid var(--embed-color); border-radius: 3px; background: var(--surface); box-shadow: 0 1px 1px var(--shadow); }
.embed-body { min-width: 0; }
.embed-author, .embed-footer { display: flex; align-items: center; gap: 7px; font-size: .8rem; }
.embed-author { font-weight: 600; margin-bottom: 5px; }
.embed-author img, .embed-footer img { width: 20px; height: 20px; border-radius: 50%; object-fit: cover; }
.embed-title { font-weight: 700; margin-bottom: 4px; }
.embed-description { font-size: .9rem; }
.embed-fields { display: grid; grid-template-columns: repeat(12, 1fr); gap: 9px; margin-top: 9px; }
.embed-field { grid-column: 1 / -1; min-width: 0; font-size: .85rem; }
.embed-field.inline { grid-column: span 4; }
.embed-field > strong { display: block; margin-bottom: 2px; }
.embed-thumbnail { grid-column: 2; grid-row: 1; width: 80px; max-height: 80px; object-fit: cover; margin-left: 16px; border-radius: 4px; }
.embed-image { grid-column: 1 / -1; max-width: 100%; max-height: 420px; object-fit: contain; margin-top: 12px; border-radius: 4px; }
.embed-provider, .embed-video, .embed-footer { margin-top: 8px; color: var(--muted); font-size: .75rem; }
.action-row { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; }
.component-button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-width: 44px; min-height: 34px; padding: 6px 14px; border-radius: 3px; color: white; font-size: .875rem; font-weight: 600; text-decoration: none; user-select: none; }
.component-button:hover { text-decoration: none; filter: brightness(.94); }
.button-primary { background: #5865f2; } .button-secondary { background: #4e5058; } .button-success { background: #248046; } .button-danger { background: #da373c; } .button-link { background: #4e5058; } .button-premium { background: #8547c6; }
.component-button[aria-disabled="true"], .select-menu.disabled { opacity: .5; filter: grayscale(.25); }
.select-menu { width: min(100%, 430px); border: 1px solid var(--border); border-radius: 4px; background: var(--surface-strong); overflow: hidden; }
.select-control { display: flex; justify-content: space-between; gap: 10px; padding: 9px 11px; color: var(--muted); }
.select-meta { border-top: 1px solid var(--border); padding: 5px 11px; color: var(--faint); font-size: .7rem; }
.select-options { list-style: none; margin: 0; padding: 4px; border-top: 1px solid var(--border); }
.select-options li { display: flex; align-items: center; gap: 8px; padding: 6px 7px; border-radius: 3px; }
.select-options li.selected { background: var(--mention-bg); }
.select-options li > span:nth-child(2) { display: grid; }
.select-options small { color: var(--muted); }
.select-options .check { margin-left: auto; }
.select-defaults { display: flex; flex-wrap: wrap; gap: 5px; padding: 6px 10px 9px; color: var(--faint); font-size: .72rem; }
.select-default { border-radius: 3px; padding: 1px 5px; background: var(--mention-bg); color: var(--mention-text); }
.component-container { --component-accent: #5865f2; display: grid; gap: 10px; width: min(100%, 620px); padding: 12px; border: 1px solid var(--border); border-left: 4px solid var(--component-accent); border-radius: 4px; background: var(--surface); }
.component-section { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; width: 100%; align-items: start; }
.section-content { display: grid; gap: 5px; min-width: 0; }
.section-accessory { max-width: 140px; }
.thumbnail { width: 96px; margin: 0; }
.thumbnail img { display: block; width: 96px; height: 96px; object-fit: cover; border-radius: 4px; }
.thumbnail figcaption { max-width: 96px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.component-separator { width: 100%; margin: 0; border: 0; }
.component-separator.spacing-1 { height: 9px; } .component-separator.spacing-2 { height: 20px; }
hr.component-separator.with-divider { height: 1px; background: var(--border); }
hr.component-separator.spacing-1 { margin: 4px 0; } hr.component-separator.spacing-2 { margin: 10px 0; }
.media-gallery { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; width: min(100%, 620px); overflow: hidden; border-radius: 4px; }
.gallery-item { position: relative; margin: 0; min-height: 120px; background: var(--surface-strong); overflow: hidden; }
.gallery-item:only-child { grid-column: 1 / -1; }
.gallery-item img, .gallery-item video { display: block; width: 100%; height: 100%; max-height: 420px; aspect-ratio: 16 / 10; object-fit: cover; }
.gallery-item figcaption { position: absolute; inset: auto 0 0; margin: 0; padding: 5px 7px; color: white; background: rgba(0,0,0,.68); }
.spoiler-media img, .spoiler-media video, .spoiler-container > *, .spoiler-file > * { filter: blur(12px); }
.spoiler-media:hover img, .spoiler-media:hover video, .spoiler-container:hover > *, .spoiler-file:hover > * { filter: none; }
.media-fallback { display: grid; place-items: center; min-width: 96px; min-height: 72px; padding: 10px; border: 1px dashed var(--border); color: var(--muted); background: var(--surface); font-size: .75rem; }
.unknown-component { width: 100%; padding: 7px 9px; border: 1px dashed var(--border); color: var(--muted); font-size: .75rem; }
.unknown-component span { color: var(--faint); }
.thread-reference { margin-top: 8px; padding: 7px 9px; border: 1px solid var(--border); border-radius: 4px; color: var(--muted); font-size: .8rem; }
.poll, .forwarded { margin-top: 8px; padding: 10px 12px; border: 1px solid var(--border); border-radius: 4px; background: var(--surface); overflow-wrap: anywhere; }
.poll { max-width: 560px; }
.poll ol { margin: 6px 0; padding-left: 24px; }
.poll li + li { margin-top: 4px; }
.poll li .component-emoji { margin-right: 5px; }
.poll-count, .poll small, .forwarded-snapshot > time { color: var(--muted); font-size: .8rem; }
.poll p, .forwarded p { margin: 4px 0 0; }
.forwarded { border-left: 3px solid var(--faint); }
.forwarded-snapshot + .forwarded-snapshot { margin-top: 8px; }
.forwarded-snapshot > time { display: block; margin: 2px 0; }
.reactions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.reaction { display: inline-flex; align-items: center; gap: 5px; min-height: 26px; padding: 2px 7px; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); font-size: .8rem; }
.transcript-footer { border-top: 1px solid var(--border); padding: 18px 24px; text-align: center; color: var(--faint); font-size: .75rem; }
.transcript-footer a { font-weight: 600; }
@media (max-width: 600px) {
  .transcript-header { padding: 20px 16px; }
  .transcript { padding: 12px 4px 36px; }
  .message { padding: 9px 6px; }
  .message-grid { grid-template-columns: 34px minmax(0, 1fr); gap: 8px; }
  .avatar { width: 32px; height: 32px; }
  .reply { margin-left: 42px; }
  .embed-field.inline { grid-column: 1 / -1; }
  .component-section { grid-template-columns: minmax(0, 1fr); }
  .section-accessory { max-width: 100%; }
  .media-gallery { grid-template-columns: 1fr; }
  .gallery-item { grid-column: 1; }
}
@media print {
  :root, [data-theme] { color-scheme: light; --bg: #fff; --surface: #f4f4f4; --surface-strong: #eee; --text: #111; --muted: #444; --faint: #555; --border: #ccc; --code: #eee; }
  .transcript { max-width: none; padding: 0; }
  .message { break-inside: avoid; }
  .spoiler-media img, .spoiler-media video, .spoiler-container > *, .spoiler-file > * { filter: none; }
  a { color: #111; }
}
`;

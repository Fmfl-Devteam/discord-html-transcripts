# Contributing

## Setup

Use Node.js 20 or newer and install the locked dependencies:

```bash
npm ci
```

Run the complete local verification before opening a pull request:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm pack --dry-run
```

Biome is the repository's only formatter and linter. Use `npm run format` to apply formatting,
organize imports, and apply safe lint fixes; use `npm run lint` for a non-mutating check.

## Changes

- Keep the public API available from `@fmfl-devteam/discord-html-transcripts`.
- Model message components against Discord API v10 and discord.js 14.27.x exports.
- Do not assume that `message.components` contains only Action Rows.
- Keep untrusted values behind the central escaping and URL-sanitizing utilities.
- Add realistic fixtures for new Discord payload shapes and an XSS regression test for new string or
  URL fields.
- Update snapshots only after reviewing the semantic markup change.
- Keep generated artifacts, coverage, credentials, `.env` files, and package tarballs out of commits.

## Pull Requests

Explain the behavior change, testing performed, and any compatibility or security implications.
Changes to exports or options require README and declaration coverage. Package publication is done
only by an authorized Fmfl-Devteam maintainer.

## Releases

The tag-triggered release workflow requires a `vX.Y.Z` tag matching `package.json`. Maintainers must
run the local verification, select the appropriate semantic version bump, review the resulting
version commit and tag, and push them with `git push origin main --follow-tags`. npm authentication
is provided by the configured Trusted Publisher; repository secrets must not contain an npm token
after the initial package publication.

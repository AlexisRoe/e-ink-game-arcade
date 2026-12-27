# 0001. Stack and setup taken over from E-ink Solitaire

Date: 2026-12-27 · Status: accepted

## Context
[E-ink Solitaire](https://github.com/AlexisRoe/e-ink-solitaire) is an offline-first PWA for the same e-ink tablets. Its stack, security setup, hooks and pipelines have proven themselves, and all apps should be maintained the same way.

## Decision
Its decisions apply here unless an ADR in this folder says otherwise. In short:
- React 19, TypeScript (strict), Vite, vite-plugin-pwa, zustand, Biome, Vitest; no UI library; plain CSS and SVG through JSX.
- Exact dependency versions, `npm ci`, npm lifecycle scripts off, GitHub Actions pinned to SHAs, one workflow per concern, Dependabot with a 7-day cooldown, git hooks with gitleaks and commitlint, releases on a tag.
- Offline first, automatic updates without a prompt, a strict CSP with Trusted Types, a self-hosted font.
- Landscape manifest, light theme by default, tap input, no transitions, minimal repaint for e-ink.
- `npm audit` blocks on high severity.

No dependency was added.

## Consequences
Fixes to the setup should be made in all repositories. The domain `arcade.mnrv.cc` in `wrangler.jsonc` is a placeholder until the first deployment.

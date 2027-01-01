# 0020. Node 26 and TypeScript 7

Date: 2027-01-01 · Status: accepted

## Context
Node 26 is the active LTS release. TypeScript 7 is the native compiler. Here TypeScript only checks types (`tsc --noEmit`): Vite transpiles the code and Biome lints it, so nothing in this repository needs the compiler API that changed with version 7.

## Decision
- Node 26.15.1 in `.nvmrc` and as the minimum in `engines`; the workflows read `.nvmrc`. `@types/node` follows the major version of Node, so `npm run outdated` still leaves it out.
- TypeScript 7.1.2, with an unchanged `tsconfig.json`. `npm run outdated` no longer hides TypeScript.
- Manual updates keep the 7-day cooldown of Dependabot, also for indirect dependencies: `npm update --before=<date>`.

No dependency was added.

## Consequences
`engine-strict` refuses to install with an older Node, so run `nvm install` after pulling. `@fontsource/atkinson-hyperlegible` stays at 5.3.1 until version 6 is older than the cooldown.

# apps/chat

Firefly's AI chat: a small Next.js 16 app (`src/app/page.tsx`, `src/app/[sessionId]/page.tsx`) that talks to the `eve` agent backend (`https://agent.firefly.land` for production builds, `https://staging-agent.firefly.land` otherwise, overridable with `NEXT_PUBLIC_EVE_HOST`; session APIs in `src/lib/api.ts`, model switching per turn via the `x-firefly-model` header in `src/lib/models.ts`). The agent's client-side tool schemas live in `packages/ai-client-tools`. It is embedded by apps/web at `/chat-iframe` (`basePath` in `next.config.ts`; `src/lib/iframeBridge.ts` mirrors the session id into the host URL) and shares the `firefly-state` session through `@dimensiondev/auth`. The root `AGENTS.md` rules apply: same Tailwind + `cn` + Lingui stack as apps/web, `@dimensiondev/ui` allowed (ADR 0007). Dev: `pnpm --filter @dimensiondev/firefly-chat dev` on :3002. Deployed as its own Vercel project configured in the Vercel console (no `vercel.json` here).

The public model IDs are only `smart`, `balanced`, `flash`, and `uncensored` (the switch under the composer shows `flash` as Auto, the default, beside Uncensored). Never put provider IDs or version mappings in client code. Routing, approved credit rates, and historical tier mappings are maintained in the firefly_agent business database (`ai_model_route` and `ai_model_credit_rate`); see that repository's `doc/model-transports.md` before adding or changing models. A missing or `default` tier selects Flash.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

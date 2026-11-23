# @dimensiondev/campaign

The runtime shared by Firefly's campaign microsites (`apps/lol-worlds-2026`, `apps/cs2-major-2026`). It ships source (no build step); Next transpiles it. Layer 1.5: only apps import it.

A campaign app is a Next.js site with its own Vercel project and `basePath`, embedded on firefly.social through an apps/web rewrite and opened top-level inside the Firefly app WebView. Everything that does not depend on the campaign itself lives here; an app keeps only its pages, components, campaign services, telemetry events, messages and theme.

## What is in it

Import each module by its path, e.g. `@dimensiondev/campaign/app/createCampaignApp`. There is no index or barrel file.

| Folder           | Modules                                                                                                                   | What                                                                                                                                                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/`           | `createCampaignApp`, `createCampaignHooks`, `hosts`, `fireflyApi`, `account`                                              | One object per app: runtime backend selection by hostname (`?api=prod\|dev` QA override), the session (`FireflyAuthClient` on the web, the app's token read on every call in the Firefly app), `requestFireflyApi`, account connection, and the login/account hooks |
| `providers/`     | `CampaignProviders`, `queryClient`                                                                                        | react-query with error reporting                                                                                                                                                                                                                                    |
| `components/`    | `Toaster`, `Eruda`                                                                                                        | The sonner toaster and in-page devtools for QA                                                                                                                                                                                                                      |
| `i18n/`          | `locale`, `getLocale`, `LanguageSync`                                                                                     | next-intl locale resolution (`locale` cookie → `Accept-Language`) for `en` / `zh-Hans` / `zh-Hant`, native-app language follow                                                                                                                                      |
| `observability/` | `telemetry`, `exceptionTracker`, `reportError`, `beaconRoute`                                                             | `CampaignTelemetry<Events>` (GA4), `createTelemetryAccountId`, tracker config, `shouldReportError` / `reportSwallowedError`, the standalone-domain exception beacon route                                                                                           |
| `bridge/`        | `requestNativeBridge`, `waitForNativeBridgeReady`, `nativeTokenSource`, `isEmbedded`, `tryOpenFireflyApp`, `useNativeApp` | Native bridge calls (iOS ready wait + retry), embed detection, deep link with store fallback                                                                                                                                                                        |
| `time/`          | `useCountdown`, `useNow`                                                                                                  | Countdown to a date and a ticking clock                                                                                                                                                                                                                             |
| `helpers/`       | `getPaginationPages`                                                                                                      | Page list with ellipses for pagers                                                                                                                                                                                                                                  |

## Starting a new campaign app

1. Copy the skeleton of `apps/cs2-major-2026` without `src/components/Cs2`, `src/services/{bracket,cs2Major}`, `src/constants/cs2Config.ts` and `public/`; rename the package, port and `basePath`.
2. Add an env entry in `packages/envs/src/<app>.ts` (copy `cs2-major-2026.ts`) and its `exports` entry.
3. `src/configs/campaign.ts`: `createCampaignApp({ standaloneHost, apiUrl, vercelEnv, basePath, serviceName, accountQueryKey })`.
4. `src/hooks/campaignHooks.ts`: `export const { useLoginState, ... } = createCampaignHooks(campaign)`.
5. `src/components/Providers.tsx` (client) calls `initCampaignExceptionTracker(campaign)` at module level and wraps `CampaignProviders` around the campaign's own data provider; the server layout renders `Providers`, `Toaster`, `LanguageSync` and `Eruda` (non-production).
6. `src/app/api/beacon/exceptions/route.ts`: `export const POST = createExceptionBeaconHandler(() => envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY)`.
7. Telemetry: an `EventId` enum + `Events` map, `new CampaignTelemetry<Events>(enabled)`, and the event names in `packages/telemetry-dictionary`.
8. Wire the embed: a rewrite in `apps/web/.next-config/rewrite.config.json`, the route under `apps/web/src/app/[locale]/(event)/event/` with a `RoutedActivityIframeModal`, and the app's row in the root `AGENTS.md` and `tsconfig.json`.

# @dimensiondev/miniapps

Single source of truth for Farcaster Mini App / Frame types, plus the host-side
building blocks shared across Firefly apps. Exports are split by concern so a
type-only consumer (e.g. the frame worker) never pulls in the Farcaster host SDK
or React.

| entry                                       | what                                                                                                                                               | runtime deps                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `@dimensiondev/miniapps/types`              | `Frame` / `FrameV1` / `FrameV2` / `FrameConfig` / `FarcasterManifest` … plus `MethodType`, `RedirectUrlResponse` and the signature-packet contract | none (`@dimensiondev/enums` is type-only) |
| `@dimensiondev/miniapps/guards`             | `isFrameV1` / `isFrameV2`                                                                                                                          | none                                      |
| `@dimensiondev/miniapps/useMiniAppEndpoint` | wires a mini app host to an iframe via `exposeToIframe` and tears it down with the effect                                                          | `react`, `@farcaster/miniapp-host`        |
| `@dimensiondev/miniapps/FarcasterFrameHost` | a `MiniAppHost` implementation whose Firefly wiring (routing, wallet, telemetry, profile lookups, i18n copy) is injected by the host app           | `@farcaster/miniapp-host`                 |

`@farcaster/miniapp-host` and `react` are optional peer dependencies — consumers
that use the hook or the host provide them; the frame worker does not.

The `workers/frame` worker is where these shapes are produced at runtime, but the
type definitions live here so both the worker and the apps depend on one module.

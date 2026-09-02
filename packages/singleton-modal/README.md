# @dimensiondev/singleton-modal

Imperative singleton-modal runtime for Firefly apps. This package is the **control plane** (open a mounted modal from any layer without importing the component). It is not a visual dialog.

- `SingletonModal` — register / open / close / abort / `openAndWaitForClose`
- `useSingletonModal` — React binding (`open` / `mounted` state + optional document events)
- `createModalEventDispatcher` — CustomEvent dispatch with handled-detection and retry

Visual shells (`Modal`, `ModalTitle`, `ModalBody`) stay in `@dimensiondev/ui`. App-specific modal catalogs, deferred clusters, and `openXxxModal` controllers stay in the app.

Layer 1 package: peer `react` only. Do not import `@dimensiondev/ui` from here — wallet cannot consume that package.

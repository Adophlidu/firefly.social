# `autoWithSignal`

Wraps a function so each call gets a fresh `AbortSignal` and aborts the previous call.

## Usage

```typescript
import { autoWithSignal } from '@dimensiondev/utils/autoWithSignal';

const search = autoWithSignal(async (signal, q: string) =>
    fetch(q, { signal }),
);
```

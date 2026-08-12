# `createDeduplicatedFetch`

Deduplicates concurrent in-flight fetches by key (results are not retained after settle).

## Usage

```typescript
import { createDeduplicatedFetch } from '@dimensiondev/utils/createDeduplicatedFetch';

const fetchOnce = createDeduplicatedFetch<string>();
await Promise.all([fetchOnce('a', fn), fetchOnce('a', fn)]); // fn runs once
```

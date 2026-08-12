# `isLinkMatchingHost` / `isSelfReference`

Matches a link host; `isSelfReference` compares against `bom.location.host`.

## Usage

```typescript
import {
    isLinkMatchingHost,
    isSelfReference,
} from '@dimensiondev/utils/isLinkMatchingHost';

isLinkMatchingHost(
    'https://firefly.social',
    'firefly.social',
); // true
```

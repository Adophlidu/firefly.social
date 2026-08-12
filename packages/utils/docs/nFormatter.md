# `nFormatter` / `humanize`

SI-abbreviates numbers (`1.5k`, `1.2M`) and locale-formats with thousand separators.

## Usage

```typescript
import {
    humanize,
    nFormatter,
} from '@dimensiondev/utils/nFormatter';

nFormatter(1500); // '1.5k'
humanize(1234567); // '1,234,567'
```

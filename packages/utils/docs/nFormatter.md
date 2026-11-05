# `nFormatter` / `humanize`

SI-abbreviates numbers (`1.5k`, `1.2M`) and locale-formats with thousand separators.

## Usage

```typescript
import {
    formatCompactCount,
    humanize,
    nFormatter,
} from '@dimensiondev/utils/nFormatter';

nFormatter(1500); // '1.5k'
humanize(1234567); // '1,234,567'
formatCompactCount('5000260'); // '5M'
formatCompactCount('-1500'); // '-1.5k'
```

`formatCompactCount` is the integer form: it accepts a `bigint` or a decimal integer string (so amounts past `Number.MAX_SAFE_INTEGER` stay exact), keeps a leading minus, and rounds half up to one decimal. Use it for chat token and credit totals. `nFormatter` stays the general number helper; it still returns `"0"` for negatives.

# `formatPercentRate`

Formats a rate in [-1, 1] as a percentage string.

## Usage

```typescript
import {
    formatPercentRate,
    formatPercentRateMin,
} from '@dimensiondev/utils/formatPercentRate';

formatPercentRate(0.1234); // '12.34%'
formatPercentRateMin(0.00001); // '<0.01%'
```

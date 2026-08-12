# `normalizeDecimalInput`

Sanitizes decimal strings for controlled number inputs.

## Usage

```typescript
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';

normalizeDecimalInput('12.3456', { maxDecimals: 2 }); // '12.34'
normalizeDecimalInput('1.', { maxDecimals: 2 }); // '1.'
```

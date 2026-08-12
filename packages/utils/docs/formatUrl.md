# `formatUrl`

Strips scheme/`www` and truncates a URL for display.

## Usage

```typescript
import { formatUrl } from '@dimensiondev/utils/formatUrl';

formatUrl('https://www.firefly.social/', 30); // 'firefly.social'
```

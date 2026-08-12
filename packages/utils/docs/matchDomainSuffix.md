# `matchDomainSuffix`

Tests whether a URL is on a domain or one of its subdomains.

## Usage

```typescript
import { matchDomainSuffix } from '@dimensiondev/utils/matchDomainSuffix';

matchDomainSuffix('https://x.com/foo', 'x.com'); // true
matchDomainSuffix(
    'https://evil-twitter.com',
    'twitter.com',
); // false
```

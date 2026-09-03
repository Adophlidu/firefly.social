# @dimensiondev/md5

Fast pure-JS MD5 hasher, shared by Firefly clients and Cloudflare Workers.

Previously this implementation was copy-pasted into `@dimensiondev/utils` and
`@dimensiondev/workers-shared`; it now lives here once and both consume it.

```ts
import { Md5 } from '@dimensiondev/md5';

Md5.hashStr('hello'); // '5d41402abc4b2a76b9719d911017c592'
```

MD5 is not cryptographically secure — use it only for non-security identifiers
(e.g. deriving a stable article id from a URL).

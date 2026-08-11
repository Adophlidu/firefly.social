# `isTopLevelDomain`

Returns whether a URL's hostname ends with a known public top-level domain. Accepts a `URL` or string (strings are parsed via `parseUrl`).

## Usage

```typescript
import { isTopLevelDomain } from '@dimensiondev/utils/isTopLevelDomain';

isTopLevelDomain('https://goodbread.nyc'); // true
isTopLevelDomain('nottoobad.eth'); // false (ENS root)
isTopLevelDomain('nottoobad.eth/1/posts'); // true (ENS with path)
isTopLevelDomain('www.example'); // false (www + single label)
```

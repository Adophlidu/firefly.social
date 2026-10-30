# `@dimensiondev/ai-quota`

Framework-agnostic Firefly AI quota types, usage helpers, check policy, and a cached HTTP client.

Apps inject `baseUrl` and `getAccessToken`; the client keeps a TTL cache with in-flight dedupe and a `force` bypass. React hooks and UI stay in each app.

```ts
import { createAiQuotaClient } from '@dimensiondev/ai-quota/client';
import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { resolveUsageCheck } from '@dimensiondev/ai-quota/usageCheckPolicy';
```

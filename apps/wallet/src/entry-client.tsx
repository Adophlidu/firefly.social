import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';
import { StartClient } from '@tanstack/react-start/client';
import { hydrateRoot } from 'react-dom/client';

// Before hydration, so the first Firefly API request already carries the test-backend key.
if (envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE === STATUS.Enabled) installFireflyDevKeyFetch();

hydrateRoot(document, <StartClient />);

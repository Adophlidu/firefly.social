import type { PublicClient } from '@lens-protocol/client';

import { createLensPublicClient } from '@/providers/lens/createLensPublicClient.js';

/** Public Lens client dedicated to the Firefly Social Account — kept separate from `lensClientHolder`. */
class FireflyLensClientHolder {
    private client: PublicClient | null = null;

    get lensClient() {
        if (!this.client) {
            this.client = createLensPublicClient();
        }
        return this.client;
    }

    setClient(client: PublicClient) {
        this.client = client;
    }
}

export const fireflyLensClientHolder = new FireflyLensClientHolder();

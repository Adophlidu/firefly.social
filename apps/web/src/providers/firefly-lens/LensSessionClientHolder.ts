import { AuthenticationError } from '@dimensiondev/utils/error';
import type { SessionClient } from '@lens-protocol/client';

/** Authenticated Lens session client dedicated to the Firefly Social Account. */
class FireflyLensSessionClientHolder {
    private client: SessionClient | null = null;

    get sessionClient(): SessionClient {
        if (!this.client) {
            throw new AuthenticationError('No session client found in Firefly Lens session holder');
        }
        return this.client;
    }

    setSessionClient(client: SessionClient) {
        this.client = client;
    }

    resetSessionClient() {
        this.client = null;
    }
}

export const fireflyLensSessionClientHolder = new FireflyLensSessionClientHolder();

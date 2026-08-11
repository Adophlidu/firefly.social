import { SessionType } from '@dimensiondev/enums';
import { NotAllowedError } from '@dimensiondev/utils/error';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';

import { BaseSession } from '#/providers/base/Session.js';
import type { Session } from '#/providers/types/Session.js';

/** Session for the Firefly Social Account (backend-managed Lens account) — see CONTEXT.md. */
export class FireflyLensSession extends BaseSession implements Session {
    constructor(
        profileId: string,
        token: string,
        createdAt: number,
        expiresAt: number,
        public refreshToken: string,
        public address: string,
        public identityToken: string,
    ) {
        super(SessionType.FireflyLens, profileId, token, createdAt, expiresAt);
    }

    override serialize(): `${SessionType}:${string}:${string}` {
        return `${super.serialize()}:${this.refreshToken ?? ''}:${this.address ?? ETH_ZERO_ADDRESS}:${this.identityToken || ''}`;
    }

    refresh(): Promise<void> {
        throw new NotAllowedError();
    }

    async destroy(): Promise<void> {
        throw new NotAllowedError();
    }
}

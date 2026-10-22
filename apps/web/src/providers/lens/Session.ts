import { SessionType } from '@dimensiondev/enums';
import { NotAllowedError } from '@dimensiondev/utils/error';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';

import { BaseSession } from '#/providers/base/Session.js';
import type { Session } from '#/providers/types/Session.js';

export class LensSession extends BaseSession implements Session {
    constructor(
        profileId: string,
        token: string,
        createdAt: number,
        expiresAt: number,
        public refreshToken: string,
        public address: string,
        public identityToken: string,
    ) {
        super(SessionType.Lens, profileId, token, createdAt, expiresAt);
    }

    // ⚠️ apps/dm/src/lib/lensSession.ts parses this exact wire format out of the shared `lens-state`
    // storage (it reads the token from the base64 body and the address from the third fragment),
    // because the standalone DM app cannot import SessionFactory. Update both together.
    override serialize(): `${SessionType}:${string}:${string}` {
        return `${super.serialize()}:${this.refreshToken ?? ''}:${this.address ?? ETH_ZERO_ADDRESS}:${this.identityToken || ''}`;
    }

    refresh(): Promise<void> {
        throw new NotAllowedError();
    }

    updateCredentialsFrom(session: LensSession): void {
        this.token = session.token;
        this.createdAt = session.createdAt;
        this.expiresAt = session.expiresAt;
        this.refreshToken = session.refreshToken;
        this.address = session.address;
        this.identityToken = session.identityToken;
    }

    async destroy(): Promise<void> {
        throw new NotAllowedError();
    }
}

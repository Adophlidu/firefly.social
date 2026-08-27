import { SessionType } from '@dimensiondev/enums';
import { unreachable } from '@dimensiondev/utils/unreachable';

import { ensureBskySessionIsValid } from '#/providers/bsky/ensureBskySessionIsValid.js';
import type { BskySession } from '#/providers/bsky/Session.js';
import { ensureFireflyLensSessionIsValid } from '#/providers/firefly-lens/ensureFireflyLensSessionIsValid.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { ensureLensSessionIsValid } from '#/providers/lens/ensureLensSessionIsValid.js';
import type { LensSession } from '#/providers/lens/Session.js';
import type { Session } from '#/providers/types/Session.js';

export async function ensureSessionIsValid(session: Session, signal?: AbortSignal) {
    signal?.throwIfAborted();

    switch (session.type) {
        case SessionType.Bsky:
            return ensureBskySessionIsValid(session as BskySession, signal);
        case SessionType.Lens:
            return ensureLensSessionIsValid(session as LensSession, signal);
        case SessionType.FireflyLens:
            return ensureFireflyLensSessionIsValid(session as FireflyLensSession, signal);
        case SessionType.Farcaster:
        case SessionType.Twitter:
        case SessionType.Firefly:
        case SessionType.Apple:
        case SessionType.Google:
        case SessionType.Telegram:
        case SessionType.Email:
            return session;
        default:
            throw unreachable(session.type);
    }
}

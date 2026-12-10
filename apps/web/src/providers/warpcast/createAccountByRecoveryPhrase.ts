import { Source } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { ForbiddenError } from '@dimensiondev/utils/error';
import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';

import { FireflyAccountAbsentError, FireflyAlreadyBoundError } from '#/constants/error.js';
import { sealRecoveryPhrase } from '#/helpers/recoveryPhraseCipher.js';
import { SessionFactory } from '#/providers/base/SessionFactory.js';
import type { FarcasterSession } from '#/providers/farcaster/Session.js';
import { getFarcasterProfileById } from '#/providers/firefly/farcaster-hub-v3/getFarcasterProfileById.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import {
    captureAccountBindConflictEvent,
    captureAccountBindSuccessEvent,
} from '#/providers/telemetry/captureAccountEvent.js';
import type { Account } from '#/providers/types/Account.js';
import type { ResponseJson } from '#/types/utility.js';

interface RecoveryPhraseLoginData {
    farcasterSession: string;
    fireflySession: string | null;
}

async function loginByRecoveryPhrase(mnemonic: string, signal?: AbortSignal) {
    // binds to the signed-in Firefly account when there is one, otherwise signs in
    const response = await fireflySessionHolder.fetch<ResponseJson<RecoveryPhraseLoginData>>(
        '/api/firefly/farcaster-recovery-phrase-login',
        {
            method: 'POST',
            body: JSON.stringify(
                await sealRecoveryPhrase(mnemonic, envs.external.NEXT_PUBLIC_RECOVERY_PHRASE_PUBLIC_KEY),
            ),
            signal,
        },
        { noStrictOK: true },
    );

    try {
        const data = resolveResponseData(response);
        if (fireflySessionHolder.session) captureAccountBindSuccessEvent(Source.Farcaster);
        return data;
    } catch (error) {
        const message = error instanceof Error ? error.message : '';
        if (message.includes('already bound')) {
            captureAccountBindConflictEvent(Source.Farcaster, 'submit');
            throw new FireflyAlreadyBoundError(Source.Farcaster);
        }
        if (message.includes('Account does not exist')) throw new FireflyAccountAbsentError(Source.Farcaster);
        if (message.includes('Forbidden')) throw new ForbiddenError();
        throw error;
    }
}

export async function createAccountByRecoveryPhrase(mnemonic: string, signal?: AbortSignal) {
    const data = await loginByRecoveryPhrase(mnemonic, signal);

    const session = SessionFactory.createSession<FarcasterSession>(data.farcasterSession);
    const fireflySession = data.fireflySession
        ? SessionFactory.createSession<FireflySession>(data.fireflySession)
        : (fireflySessionHolder.session ?? undefined);
    const profile = await getFarcasterProfileById(session.profileId);

    return {
        session,
        profile,
        fireflySession,
    } satisfies Account;
}

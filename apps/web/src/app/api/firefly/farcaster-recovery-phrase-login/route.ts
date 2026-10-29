import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { ensureHexPrefix } from '@dimensiondev/web3/utils/ensureHexPrefix';
import { first } from 'lodash-es';
import type { NextRequest } from 'next/server.js';
import urlcat from 'urlcat';
import { z } from 'zod/v3';

import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { getHeadersWithZodSchema } from '#/helpers/getHeadersWithZodSchema.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { openRecoveryPhrase } from '#/helpers/recoveryPhraseCipher.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { FAKE_SIGNER_REQUEST_TOKEN, FarcasterSession } from '#/providers/farcaster/Session.js';
import { FireflySession } from '#/providers/firefly/Session.js';
import type { FarcasterRecoveryPhraseLoginResponse, LoginResponse } from '#/providers/types/Firefly.js';
import { decryptAes256, encryptAes256 } from '#/services/crypto.js';
import { settings } from '#/settings/index.js';

const MNEMONIC_WORD_COUNTS = [12, 15, 18, 21, 24];

const HeadersSchema = z.object({
    // present when binding to the signed-in Firefly account, absent when signing in
    authorization: z.string().optional(),
});

// the browser seals the phrase with NEXT_PUBLIC_RECOVERY_PHRASE_PUBLIC_KEY
const BodySchema = z.object({
    epk: z.string(),
    iv: z.string(),
    ciphertext: z.string(),
});

const MnemonicSchema = z
    .string()
    .transform((value) => value.trim().toLowerCase().split(/\s+/).join(' '))
    .refine((value) => MNEMONIC_WORD_COUNTS.includes(value.split(' ').length), 'Invalid recovery phrase.');

type LoginData = NonNullable<LoginResponse['data']> & {
    signerPublickey?: string;
    signerPrivatekey?: string;
};

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    if (!FEATURE_FLAGS.farcasterRecoveryPhrase) return createErrorResponseJson('Not found.', { status: 404 });

    const { authorization } = getHeadersWithZodSchema(request, HeadersSchema);
    const sealed = await getJsonBodyWithZodSchema(request, BodySchema);
    const opened = await openRecoveryPhrase(sealed, envs.internal.RECOVERY_PHRASE_PRIVATE_KEY).catch(() => null);
    if (opened === null) return createErrorResponseJson('Invalid recovery phrase.', { status: 400 });
    const mnemonic = MnemonicSchema.parse(opened);

    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/farcaster_account/login/fid');
    const response = await fetchJson<FarcasterRecoveryPhraseLoginResponse>(
        url,
        {
            method: 'POST',
            headers: authorization ? { Authorization: authorization } : undefined,
            body: JSON.stringify({
                mnemonicPhrase: encryptAes256(
                    mnemonic,
                    envs.internal.SESSION_CIPHER_KEY,
                    envs.internal.SESSION_CIPHER_IV,
                ),
                isForce: true,
            }),
        },
        { noStrictOK: true },
    );

    // error codes shared with the native apps
    if (response.code >= 230 && response.code <= 233) {
        return createErrorResponseJson('This Farcaster account has already bound to another Firefly account.', {
            status: 409,
        });
    }
    if (response.code === 103) return createErrorResponseJson('Account does not exist.', { status: 404 });
    if (response.code === 403) return createErrorResponseJson('Forbidden.', { status: 403 });
    // a successful login/fid response carries only `data`, without `code`
    if (!response.data) {
        return createErrorResponseJson(first(response.error) ?? 'Failed to login with recovery phrase.', {
            status: 400,
        });
    }

    const data = parseJson<LoginData>(
        decryptAes256(response.data, envs.internal.SESSION_CIPHER_KEY, envs.internal.SESSION_CIPHER_IV),
    );
    if (!data?.fid || !data.signerPrivatekey) {
        return createErrorResponseJson('Failed to login with recovery phrase.', { status: 400 });
    }

    const farcasterSession = new FarcasterSession(
        `${data.fid}`,
        ensureHexPrefix(data.signerPrivatekey),
        0,
        0,
        FAKE_SIGNER_REQUEST_TOKEN,
    );

    // binding keeps the current Firefly session, so only a sign-in returns a new one
    const fireflySession =
        !authorization && data.access_token_v3
            ? new FireflySession(
                  data.uid ?? data.accountId,
                  envs.external.NEXT_PUBLIC_FIREFLY_JWT_V3 === STATUS.Enabled ? '' : data.accessToken,
                  farcasterSession,
                  null,
                  false,
                  {
                      isNew: data.isNew,
                      uid: data.uid,
                      accountId: data.accountId,
                      avatar: data.avatar,
                      displayName: data.displayName,
                  },
                  {
                      accessToken: data.access_token_v3,
                      refreshToken: data.refresh_token_v3,
                      sessionId: data.session_id,
                  },
              )
            : null;
    if (!authorization && !fireflySession) {
        return createErrorResponseJson('Failed to login with recovery phrase.', { status: 400 });
    }

    return createSuccessResponseJson(
        {
            farcasterSession: farcasterSession.serialize(),
            fireflySession: fireflySession?.serialize() ?? null,
        },
        {
            headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, private',
                Pragma: 'no-cache',
            },
        },
    );
});

import { SEVEN_DAYS } from '@dimensiondev/constants/static';
import { AsyncStatus, Source, SourceInURL } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { parseJson } from '@dimensiondev/utils/parseJson';
import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { ensureHexPrefix } from '@dimensiondev/web3/utils/ensureHexPrefix';
import { t } from '@lingui/core/macro';
import { compact } from 'lodash-es';
import { sha256, toHex } from 'viem';

import { FetchError, SessionExpiredError } from '#/constants/error.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { deduplicateMetrics, isSameMetricsAccount } from '#/helpers/deduplicateMetrics.js';
import { enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { getAccountMetricsData } from '#/helpers/getAccountMetricsData.js';
import { getAllAccounts } from '#/helpers/getAllProfiles.js';
import { getProfileState } from '#/helpers/getProfileState.js';
import { getSessionFromStorageBySource } from '#/helpers/getSessionFromStorage.js';
import { resolveSessionHolderFromProfileSource } from '#/helpers/resolveSessionHolder.js';
import { logger } from '#/libs/Logger.js';
import { FAKE_SIGNER_REQUEST_TOKEN, FarcasterSession } from '#/providers/farcaster/Session.js';
import { deleteMetrics } from '#/providers/firefly/metrics/deleteMetrics.js';
import { downloadMetaInfo } from '#/providers/firefly/metrics/downloadMetaInfo.js';
import { downloadMetrics } from '#/providers/firefly/metrics/downloadMetrics.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { ensureLensSessionIsValid } from '#/providers/lens/ensureLensSessionIsValid.js';
import { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import { setPrivyAsLensManager } from '#/providers/lens/setPrivyAsLensManager.js';
import { captureAccountLoginEvent } from '#/providers/telemetry/captureAccountEvent.js';
import { TwitterAuthProvider } from '#/providers/twitter/Auth.js';
import {
    assertTwitterAuthTransition,
    beginTwitterAuthTransition,
    isTwitterAuthTransitionCurrent,
    runTwitterAuthTransition,
    TwitterAuthTransitionSupersededError,
} from '#/providers/twitter/AuthTransition.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import type { Account } from '#/providers/types/Account.js';
import type { FarcasterMetricsData, LensMetricsData, MetricsItemToUpload } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { decryptAes256 } from '#/services/crypto.js';
import { uploadMetricsToFirefly } from '#/services/uploadMetrics.js';
import type { ResponseJson } from '#/types/utility.js';

function decryptCipherText(passcode: string, text: string) {
    const key = sha256(toHex(passcode)).replace(/^0x/, '');
    return decryptAes256(text, key, envs.external.NEXT_PUBLIC_PASSCODE_IV);
}

async function getLocalMetrics(passcode: string) {
    const allAccounts = getAllAccounts();
    return Promise.all(allAccounts.map((account) => getAccountMetricsData(account, passcode)));
}

export async function uploadLocalMetrics(passcode: string) {
    const localMetrics = await getLocalMetrics(passcode);

    const validMetrics = compact(localMetrics);
    if (!validMetrics.length) throw new Error('No valid metrics data to upload.');

    return uploadMetricsToFirefly(passcode, validMetrics);
}

export async function downloadAccounts() {
    const response = await downloadMetaInfo();
    return deduplicateMetrics(response.metrics);
}

/**
 * merge local metrics with remote metrics
 * @param passcode
 */
export async function mergeMetrics(passcode: string, enqueueMessage = true) {
    const localMetrics = await getLocalMetrics(passcode);

    const validLocalMetrics = compact(localMetrics);

    const remoteMetricsResponse = await downloadMetrics(passcode);
    const remoteMetrics = deduplicateMetrics(remoteMetricsResponse.metrics).map(
        ({ identity: _identity, ...metric }) => metric,
    );

    // merge local metrics with remote metrics, if local metrics is not in remote metrics, add it to remote metrics
    const mergedMetrics: MetricsItemToUpload[] = remoteMetrics.map((item) => {
        const platform = item.metaInfo.platform;
        return {
            source: platform === 'bluesky' ? Source.Bsky : resolveSocialSource(platform),
            metrics: item,
        };
    });
    for (const localMetric of validLocalMetrics) {
        const { platform, profileId } = localMetric.metrics.metaInfo;
        const index = remoteMetrics.findIndex((metric) =>
            isSameMetricsAccount(metric.metaInfo, { platform, profileId }),
        );

        if (index !== -1) {
            mergedMetrics[index] = localMetric;
        } else {
            mergedMetrics.push(localMetric);
        }
    }

    await uploadMetricsToFirefly(passcode, compact(mergedMetrics));

    const metricIdsToDelete: string[] = [];
    const newAccounts: Account[] = [];
    for (const info of remoteMetrics) {
        if (
            info.metaInfo.platform === 'bluesky' ||
            validLocalMetrics.some((x) => isSameMetricsAccount(x.metrics.metaInfo, info.metaInfo))
        ) {
            continue;
        }

        const { platform, loginTime } = info.metaInfo;

        if (platform === 'x') {
            const isLatest = remoteMetrics.every((metric) => {
                if (metric.metaInfo.platform !== platform || metric.metaInfo.profileId === info.metaInfo.profileId) {
                    return true;
                }

                return Number(metric.metaInfo.loginTime) <= Number(loginTime);
            });
            if (!isLatest) continue;
        }

        const { ciphertext, metaInfo } = info;
        const { profileId, profileHandle, name, avatar } = metaInfo;

        const source = resolveSocialSource(platform);
        if (!source) continue;

        const now = Date.now();
        const profileState = getProfileState(source);
        const sessionHolder = resolveSessionHolderFromProfileSource(source);
        const profile = {
            ...createDummyProfile(source),
            profileId,
            handle: profileHandle,
            displayName: name,
            pfp: avatar,
            isProUser: undefined,
            verified: false,
        } satisfies Profile;

        const currentSession = getSessionFromStorageBySource(source);

        switch (source) {
            case Source.Lens: {
                const data = parseJson<LensMetricsData>(decryptCipherText(passcode, ciphertext));
                if (!data) {
                    logger.warn('[mergeMetrics] Failed to decrypt lens metrics data');
                    continue;
                }
                let session = new LensSession(
                    profileId,
                    data.token,
                    now,
                    now + SEVEN_DAYS,
                    data.refresh_token,
                    data.address,
                    data.identity_token,
                );
                try {
                    session = await ensureLensSessionIsValid(session);
                } catch (error) {
                    if (error instanceof SessionExpiredError) {
                        metricIdsToDelete.push(`${SourceInURL.Lens}:${profileId}`);
                        if (enqueueMessage) {
                            enqueueWarningMessage(t`Your Lens login token has expired. Please sign in again.`);
                        }
                        continue;
                    }
                    // Unexpected: falls through and reuses a possibly-invalid session.
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'metrics',
                        op: 'ensureLensSessionIsValid',
                    });
                }

                const account = {
                    profile,
                    session,
                    origin: 'sync',
                } satisfies Account;
                if (!currentSession) {
                    profileState.__setStatus__(AsyncStatus.Pending);

                    try {
                        profileState.addAccount(account, true);
                        await lensSessionHolder.resumeSession(session);
                        await runInSafeAsync(() => setPrivyAsLensManager(account), {
                            onError: (error) =>
                                captureException(ExceptionId.RUNTIME_ERROR, error, {
                                    handler: 'metrics',
                                    op: 'setPrivyAsLensManager',
                                }),
                        });
                    } catch (error) {
                        profileState.removeAccount(account);
                        profileState.resetCurrentAccount();
                        lensSessionHolder.removeSession();
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'metrics',
                            op: 'resumeLensSession',
                        });
                        continue;
                    } finally {
                        profileState.__setStatus__(AsyncStatus.Idle);
                    }
                } else {
                    profileState.addAccount(account, false);
                }

                captureAccountLoginEvent(account);
                newAccounts.push(account);
                break;
            }

            case Source.Farcaster: {
                const data = parseJson<FarcasterMetricsData>(decryptCipherText(passcode, ciphertext));
                if (!data) {
                    logger.warn('[mergeMetrics] Failed to decrypt farcaster metrics data');
                    continue;
                }

                const session = new FarcasterSession(
                    profileId,
                    ensureHexPrefix(data.signer_private_key),
                    now,
                    now,
                    FAKE_SIGNER_REQUEST_TOKEN,
                );
                const account = {
                    profile,
                    session,
                    origin: 'sync',
                } satisfies Account;
                if (!currentSession) {
                    profileState.__setStatus__(AsyncStatus.Pending);

                    try {
                        profileState.addAccount(account, true);
                        await sessionHolder.resumeSession(session);
                        await runInSafeAsync(() => getProfileState(source)?.refreshCurrentAccount(false));
                    } catch (error) {
                        profileState.removeAccount(account);
                        profileState.resetCurrentAccount();
                        sessionHolder.removeSession();
                        captureException(ExceptionId.RUNTIME_ERROR, error, {
                            handler: 'metrics',
                            op: 'resumeFarcasterSession',
                        });
                        continue;
                    } finally {
                        profileState.__setStatus__(AsyncStatus.Idle);
                    }
                } else {
                    profileState.addAccount(account, false);
                }
                captureAccountLoginEvent(account);
                newAccounts.push(account);
                break;
            }
            case Source.Twitter: {
                let payload: SessionPayload;
                try {
                    const payloadResponse = await fireflySessionHolder.fetchWithSession<ResponseJson<SessionPayload>>(
                        '/api/twitter/decrypt-session',
                        {
                            method: 'POST',
                            body: JSON.stringify({
                                ciphertext,
                                encryptKey: sha256(toHex(passcode)).replace(/^0x/, ''),
                            }),
                        },
                    );
                    payload = resolveResponseData(payloadResponse);
                } catch (error) {
                    // A 400 means the blob is unreadable or X rejected its credentials: the
                    // metric is dead, drop it as the /me check below does. Anything else aborts.
                    if (!(error instanceof FetchError && error.status === 400)) throw error;
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'metrics',
                        op: 'decryptTwitterSession',
                    });
                    metricIdsToDelete.push(`${SourceInURL.X}:${profileId}`);
                    continue;
                }

                const session = new TwitterSession(profileId, '', now, now, payload);

                // Validate the token by calling Twitter API with explicit payload headers
                const meResponse = await runInSafeAsync(
                    () =>
                        fetchJson<ResponseJson<unknown>>('/api/twitter/me', {
                            headers: TwitterSession.payloadToHeaders(payload),
                        }),
                    {
                        onError: (error) =>
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'metrics',
                                op: 'validateTwitterToken',
                            }),
                    },
                );
                if (!meResponse?.success) {
                    metricIdsToDelete.push(`${SourceInURL.X}:${profileId}`);
                    continue;
                }

                const account = {
                    profile,
                    session,
                    origin: 'sync',
                } satisfies Account;
                if (!currentSession) {
                    const transition = beginTwitterAuthTransition();
                    profileState.__setStatus__(AsyncStatus.Pending);

                    try {
                        const sessionPayload = await runTwitterAuthTransition(transition, async (signal) => {
                            profileState.addAccount(account, true);
                            await sessionHolder.resumeSession(session);
                            signal.throwIfAborted();
                            return TwitterAuthProvider.login(false, signal);
                        });
                        if (!sessionPayload) throw new Error('Failed to restore Twitter session.');
                        assertTwitterAuthTransition(transition);
                    } catch (error) {
                        if (!(error instanceof TwitterAuthTransitionSupersededError)) {
                            profileState.removeAccount(account);
                            profileState.resetCurrentAccount();
                            sessionHolder.removeSession();
                            profileState.__setStatus__(AsyncStatus.Idle);
                            captureException(ExceptionId.RUNTIME_ERROR, error, {
                                handler: 'metrics',
                                op: 'resumeTwitterSession',
                            });
                        }
                        continue;
                    } finally {
                        if (isTwitterAuthTransitionCurrent(transition)) {
                            profileState.__setStatus__(AsyncStatus.Idle);
                        }
                    }
                } else {
                    profileState.addAccount(account, false);
                }
                captureAccountLoginEvent(account);
                newAccounts.push(account);
                break;
            }
            case Source.Bsky:
                break;
            default:
                safeUnreachable(source);
        }
    }

    // delete unused metrics
    if (metricIdsToDelete.length > 0) {
        runInSafeAsync(() => deleteMetrics(passcode, metricIdsToDelete));
    }

    if (enqueueMessage) {
        enqueueSuccessMessage(t`Multi-device login sessions synced successfully.`);
    }

    return { newAccounts };
}

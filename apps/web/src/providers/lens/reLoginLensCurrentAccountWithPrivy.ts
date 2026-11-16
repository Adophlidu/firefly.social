import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { isCancelledError } from '@tanstack/react-query';

import { FireflyResponseCode } from '#/constants/responseCode.js';
import { getAccountMetricsData } from '#/helpers/getAccountMetricsData.js';
import { isSameAccount } from '#/helpers/isSameAccount.js';
import { logger } from '#/libs/Logger.js';
import { checkPasscode } from '#/providers/firefly/metrics/checkPasscode.js';
import { autoLoginWithPrivy } from '#/providers/lens/autoLoginWithPrivy.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { Account } from '#/providers/types/Account.js';
import { uploadMetricsToFirefly } from '#/services/uploadMetrics.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';
import { useTokenPasswordStore } from '#/store/useTokenPasswordStore.js';

export async function reLoginLensCurrentAccountWithPrivy(account: Account) {
    try {
        const result = await runInSafeAsync(() => autoLoginWithPrivy(account.profile.profileId), {
            onError: (error) => {
                // A logout or account switch cancelled the connections query the Privy wallet
                // lookup awaits: not a failure, and there is nothing left to re-login.
                if (isCancelledError(error)) return;
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'reLoginLensCurrentAccountWithPrivy',
                    op: 'autoLoginWithPrivy',
                });
            },
        });
        const accountByPrivy = result?.account;
        if (accountByPrivy && isSameAccount(account, accountByPrivy)) {
            useLensProfileStore.getState().updateCurrentAccount(accountByPrivy);
            await lensSessionHolder.resumeSession(accountByPrivy.session);
            logger.info('re-login succeeded');

            // upload metrics after re-login
            runInSafeAsync(async () => {
                const localPassword = useTokenPasswordStore.getState().password;
                if (!localPassword) return;

                const result = await checkPasscode(localPassword, true);
                if (result?.code !== FireflyResponseCode.SUCCESS) return;

                const metricsData = await getAccountMetricsData(accountByPrivy, localPassword);
                if (metricsData) {
                    await uploadMetricsToFirefly(localPassword, [metricsData]);
                }
            });
        }
    } catch (error) {
        captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'reLoginLensCurrentAccountWithPrivy' });
        logger.error('reLoginLensCurrentAccountWithPrivy failed', error);

        // On error, just re-use the existing session
        useLensProfileStore.getState().updateCurrentAccount(account);
        await lensSessionHolder.resumeSession(account.session as LensSession);
    }
}

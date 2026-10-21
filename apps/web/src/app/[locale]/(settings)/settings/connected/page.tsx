'use client';

import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { Trans } from '@lingui/react/macro';

import { AccountCards } from '#/app/[locale]/(settings)/components/AccountCard.js';
import { FireflyAccountCard } from '#/app/[locale]/(settings)/components/FireflyAccountCard.js';
import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { ThirdPartAccounts } from '#/app/[locale]/(settings)/components/ThirdPartAccounts.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

export default function Connected() {
    const isLogin = useIsLoginFirefly();

    return (
        <SettingsSection title={<Trans>Connected accounts</Trans>}>
            {!isLogin ? (
                <NotLoginFallback source={Source.Posts} />
            ) : (
                <>
                    <FireflyAccountCard />

                    <AccountCards />

                    {envs.external.NEXT_PUBLIC_THIRD_PARTY_AUTH === STATUS.Enabled ? <ThirdPartAccounts /> : null}
                </>
            )}
        </SettingsSection>
    );
}

'use client';

import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { PROFILE_ACTION_ID } from '#/components/Profile/SocialProfileInfo.js';

/** Name and copyable UID of a Firefly account; the title bar shows the name once this scrolls away. */
export const FireflyAccountCard = memo(function FireflyAccountCard({ account }: { account: FireflyAccountProfile }) {
    const uid = account.uid;
    return (
        <div className="relative z-30 px-6 pb-4 pt-2">
            <div id={PROFILE_ACTION_ID} className="flex min-w-0 flex-col">
                <h1 className="truncate text-xl font-bold leading-[30px] text-lightMain">
                    {account.displayName || t`Firefly User`}
                </h1>
                <div className="flex items-center gap-1 text-xs leading-4 text-secondary">
                    <span>
                        <Trans>UID: {uid}</Trans>
                    </span>
                    <CopyTextButton text={uid} className="size-5" />
                </div>
            </div>
        </div>
    );
});

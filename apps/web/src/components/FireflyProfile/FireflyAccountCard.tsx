'use client';

import type { FireflyAccountProfile } from '@dimensiondev/types/firefly';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

/** Name and copyable UID of a Firefly account; the title bar shows the name once this scrolls away. */
export const FireflyAccountCard = memo(function FireflyAccountCard({ account }: { account: FireflyAccountProfile }) {
    const uid = account.uid;
    return (
        <div className="relative z-30 px-6 pb-4 pt-2">
            <div data-profile-action className="flex min-w-0 flex-col">
                <h1 className="truncate text-[22px] font-semibold leading-[30px] text-main">
                    {account.displayName || t`Firefly User`}
                </h1>
                <div className="flex items-center gap-1 text-xs font-medium leading-4 text-main/50">
                    <span>
                        <Trans>UID: {uid}</Trans>
                    </span>
                    <CopyTextButton text={uid} className="size-5" />
                </div>
            </div>
        </div>
    );
});

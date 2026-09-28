import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';

interface Props {
    message?: ReactNode;
    className?: string;
}

/** Shared empty state for the wallets-home tabs (Figma 2872:25105). */
export const TabEmptyState = memo(function TabEmptyState({ message, className }: Props) {
    return (
        <div className={classNames('flex w-full flex-col items-center gap-2 px-4 pb-16 pt-20', className)}>
            <NoDataIllustration className="size-[88px]" />
            <p className="text-[13px] uppercase leading-5 text-second">{message ?? <Trans>No data</Trans>}</p>
        </div>
    );
});

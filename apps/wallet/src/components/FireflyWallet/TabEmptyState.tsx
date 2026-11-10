import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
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
        <NoResultsFallback
            size="sm"
            icon={<NoDataIllustration width={120} height={96} className="text-third" />}
            message={message ?? <Trans>No data</Trans>}
            messageClassName="mt-0 text-small uppercase leading-5"
            className={cn('w-full gap-2 px-4 pb-16 pt-20', className)}
        />
    );
});

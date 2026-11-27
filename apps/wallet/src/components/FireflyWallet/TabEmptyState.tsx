import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface Props {
    message?: ReactNode;
    className?: string;
}

/** Shared empty state for the wallets-home tabs (Figma 2872:25105). */
export const TabEmptyState = memo(function TabEmptyState({ message, className }: Props) {
    return (
        <NoResultsFallback
            size="md"
            illustration={NoDataIllustration}
            message={message ?? <Trans>No data</Trans>}
            className={cn('px-4', className)}
        />
    );
});

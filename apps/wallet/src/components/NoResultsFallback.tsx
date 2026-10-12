import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import type { HTMLProps, ReactNode } from 'react';

import NoDataIllustration from '#/assets/firefly-wallet/no-data.svg';

export interface NoResultsFallbackProps extends HTMLProps<HTMLDivElement> {
    message?: ReactNode;
    icon?: ReactNode;
}

export function NoResultsFallback({ icon, message, className, ...rest }: NoResultsFallbackProps) {
    return (
        <div className={classNames('flex flex-col items-center py-12 text-secondary', className)} {...rest}>
            {icon ?? <NoDataIllustration className="size-[88px]" />}
            <div className="mt-3 break-words text-center text-medium font-bold">
                {message ?? (
                    <div className="mt-10">
                        <Trans>There is no data available for display.</Trans>
                    </div>
                )}
            </div>
        </div>
    );
}

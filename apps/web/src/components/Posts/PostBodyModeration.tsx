'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { EyeOffIcon } from '@dimensiondev/icons/EyeOffIcon';
import { Alert, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import type { PostBodyContentProps } from '#/components/Posts/PostBodyContent.js';

export const PostBodyModeration = memo(function PostBodyModeration(props: PostBodyContentProps) {
    const { isDetail, disablePadding } = props;

    const isMedium = useIsMedium('max');
    const noLeftPadding = isDetail || isMedium || disablePadding;

    return (
        <div
            className={cn({
                'pl-[var(--post-indent,52px)]': !noLeftPadding,
            })}
        >
            <Alert className="mt-4">
                <EyeOffIcon />
                <AlertTitle>
                    <Trans>Content warning: Adult Content</Trans>
                </AlertTitle>
                <AlertDescription>
                    <Trans>Firefly labeled this post as containing Adult Content.</Trans>
                </AlertDescription>
            </Alert>
        </div>
    );
});

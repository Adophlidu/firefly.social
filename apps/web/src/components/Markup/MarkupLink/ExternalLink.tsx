import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { ExternalLink as GenericExternalLink } from '@dimensiondev/ui/ExternalLink';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { Link } from '#/components/Link.js';

interface ExternalLinkProps {
    title: string;
    className?: string;
    showExternalIcon?: boolean;
}

export const ExternalLink = memo<ExternalLinkProps>(function ExternalLink({ showExternalIcon, className, ...props }) {
    return (
        <GenericExternalLink
            {...props}
            // In-text links need a non-colour cue against the surrounding text (WCAG 1.4.1).
            className={cn('underline', className)}
            LinkComponent={Link}
            externalIcon={
                showExternalIcon ? (
                    <ArrowUpRightIcon aria-hidden className="ml-0.5 inline-block size-3 align-baseline" />
                ) : null
            }
        />
    );
});

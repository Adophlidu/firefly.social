import { ExternalLink as GenericExternalLink } from '@dimensiondev/ui/ExternalLink';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

import { Link } from '#/components/Link.js';

interface ExternalLinkProps {
    title: string;
    className?: string;
    showExternalIcon?: boolean;
}

export const ExternalLink = memo<ExternalLinkProps>(function ExternalLink({ showExternalIcon, ...props }) {
    return (
        <GenericExternalLink
            {...props}
            LinkComponent={Link}
            externalIcon={
                showExternalIcon ? (
                    <ArrowUpRightIcon aria-hidden className="ml-0.5 inline-block size-3 align-baseline" />
                ) : null
            }
        />
    );
});

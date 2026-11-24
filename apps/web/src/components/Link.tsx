'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { isSelfReference } from '@dimensiondev/utils/isLinkMatchingHost';
import { forwardRef, useCallback } from 'react';

import { openAndWaitForCloseConfirmLeavingModal } from '#/controllers/openConfirmLeavingModal.js';
import { Link as OriginalLink } from '#/esm/Link.js';
import { interceptExternalUrl } from '#/helpers/interceptExternalUrl.js';
import { isTrustedUrl } from '#/helpers/isTrustedUrl.js';
import { openWindow } from '#/helpers/openWindow.js';
import { useInternalLink } from '#/hooks/useInternalLink.js';

type LinkProps = React.ComponentProps<typeof OriginalLink>;

interface ResolvedLinkProps extends LinkProps {
    internalLink?: string;
}

const ResolvedLink = forwardRef<HTMLAnchorElement, ResolvedLinkProps>(function ResolvedLink(
    { href, onClick, internalLink, ...rest },
    ref,
) {
    const isTrusted = isTrustedUrl(href);
    const openConfirmModal = !isTrusted && !internalLink && typeof href === 'string';

    const onLinkClick = useCallback(
        async (event: React.MouseEvent<HTMLAnchorElement>) => {
            onClick?.(event);
            if (openConfirmModal) {
                event.preventDefault();
                const intercepted = await interceptExternalUrl(href);
                if (intercepted) return;
                const confirmed = await openAndWaitForCloseConfirmLeavingModal(href);
                if (confirmed) openWindow(href);
            }
        },
        [onClick, openConfirmModal, href],
    );

    return (
        <OriginalLink
            ref={ref}
            data-prevent-progress={openConfirmModal}
            {...rest}
            target={internalLink ? (!isSelfReference(internalLink) ? '_blank' : '_self') : rest.target}
            href={internalLink || href}
            onClick={onLinkClick}
        />
    );
});

const AbsoluteLink = forwardRef<HTMLAnchorElement, LinkProps & { href: string }>(function AbsoluteLink(props, ref) {
    const { data: internalLink } = useInternalLink(props.href);
    return <ResolvedLink ref={ref} {...props} internalLink={internalLink} />;
});

/**
 * Would show a confirmation modal if the link is external and not trusted
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(props, ref) {
    const { href } = props;
    // next/link reports `Cannot prefetch` for an href `new URL()` rejects; such text is not a link.
    if (typeof href === 'string' && !URL.canParse(href, SITE_URL)) {
        return <span className={props.className}>{props.children}</span>;
    }
    // Only absolute urls can map to an internal route; skip the query observer for the rest.
    if (typeof href === 'string' && href.startsWith('http')) return <AbsoluteLink ref={ref} {...props} href={href} />;
    return <ResolvedLink ref={ref} {...props} />;
});

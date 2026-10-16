import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { ExternalLink as GenericExternalLink, type ExternalLinkLinkProps } from '@dimensiondev/ui/ExternalLink';
import { memo } from 'react';

import { navigate, resolveHostPath } from '#/bridge/host.js';

/**
 * A link inside message text. The shared component owns URL parsing and truncation; this wrapper
 * only supplies the anchor.
 *
 * No link may ever load inside this frame. The shared component marks a same-host URL as a
 * self-reference and would give it `target="_self"` — but "same host" here is firefly.social,
 * because DM is served through its `/dm-iframe` rewrite, so following such a link would nest the
 * whole site inside the DM panel. A firefly.social link therefore goes to the host through the
 * navigate bridge, which routes the top window; everything else opens in a new tab.
 */
function PlainLink({ children, href, onClick, target: _target, ...props }: ExternalLinkLinkProps) {
    const hostPath = resolveHostPath(href);

    return (
        <a
            {...props}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => {
                onClick?.(event);
                if (!hostPath) return;
                event.preventDefault();
                navigate(hostPath);
            }}
        >
            {children}
        </a>
    );
}

interface ExternalLinkProps {
    title: string;
    className?: string;
    showExternalIcon?: boolean;
}

export const ExternalLink = memo<ExternalLinkProps>(function ExternalLink({ showExternalIcon, ...props }) {
    return (
        <GenericExternalLink
            {...props}
            LinkComponent={PlainLink}
            externalIcon={
                showExternalIcon ? (
                    <ArrowUpRightIcon aria-hidden className="ml-0.5 inline-block size-3 align-baseline" />
                ) : null
            }
        />
    );
});

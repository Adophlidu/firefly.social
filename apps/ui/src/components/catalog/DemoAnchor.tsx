import type { AnchorHTMLAttributes, MouseEvent } from 'react';

/** Plain-anchor stand-in for the app's real Link (trusted-URL/confirm-modal routing) in catalog demos. */
export function DemoAnchor({
    replace: _replace,
    onClick,
    ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { replace?: boolean }) {
    return (
        <a
            {...props}
            onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                onClick?.(event);
            }}
        />
    );
}

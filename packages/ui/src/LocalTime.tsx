'use client';

import { useMounted } from '@dimensiondev/hooks/useMounted';
import { useLingui } from '@lingui/react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { ExtraProps } from 'react-markdown';

interface LocalTimeProps extends ComponentPropsWithoutRef<'time'>, ExtraProps {
    children?: ReactNode;
    /** From the markdown `datetime` attribute; react-markdown passes it camel-cased. */
    dateTime?: string;
}

function formatLocal(instant: Date, locale: string): string {
    return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
    }).format(instant);
}

/**
 * A `<time datetime>` from the agent, shown in the viewer's timezone once
 * the page is on the client. Until then (and whenever the instant does not
 * parse) it renders the UTC text the agent wrote, so server render and
 * client render start identical and nothing hydrates mismatched.
 */
export function LocalTime({ dateTime, children, title, node: _node, ...props }: LocalTimeProps) {
    const mounted = useMounted();
    const { i18n } = useLingui();
    const instant = dateTime ? new Date(dateTime) : null;
    const valid = instant !== null && !Number.isNaN(instant.getTime());
    if (!mounted || !valid) {
        return (
            <time dateTime={dateTime} title={title} {...props}>
                {children}
            </time>
        );
    }
    const utc = typeof children === 'string' ? children : instant.toISOString();
    return (
        <time dateTime={dateTime} title={title ?? utc} {...props}>
            {formatLocal(instant, i18n.locale)}
        </time>
    );
}

'use client';

import {
    HlsPlayer as GenericHlsPlayer,
    type HlsPlayerErrorKind,
    type HlsPlayerProps,
} from '@dimensiondev/ui/HlsPlayer';
import { safeUnreachable } from '@dimensiondev/utils';
import { Trans } from '@lingui/react/macro';

function renderErrorMessage(kind: HlsPlayerErrorKind) {
    switch (kind) {
        case 'unavailable':
            return <Trans>Stream unavailable.</Trans>;
        case 'media-error':
            return <Trans>Media error. Attempting recovery...</Trans>;
        case 'unrecoverable':
            return <Trans>Unrecoverable player error.</Trans>;
        case 'unsupported-format':
            return <Trans>Failed to load video source. Format may be unsupported.</Trans>;
        default:
            safeUnreachable(kind);
            return null;
    }
}

type Props = Omit<
    HlsPlayerProps,
    'streamingErrorTitle' | 'retryLabel' | 'liveLabel' | 'gifLabel' | 'renderErrorMessage'
>;

export function HlsPlayer(props: Props) {
    return (
        <GenericHlsPlayer
            {...props}
            streamingErrorTitle={<Trans>Streaming Error</Trans>}
            retryLabel={<Trans>Retry Stream</Trans>}
            liveLabel={<Trans>Live</Trans>}
            gifLabel={<Trans>GIF</Trans>}
            renderErrorMessage={renderErrorMessage}
        />
    );
}

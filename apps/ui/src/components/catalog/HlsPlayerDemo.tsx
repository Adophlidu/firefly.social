'use client';

import { HlsPlayer, type HlsPlayerErrorKind } from '@dimensiondev/ui/HlsPlayer';

function renderErrorMessage(kind: HlsPlayerErrorKind) {
    switch (kind) {
        case 'unavailable':
            return 'Stream unavailable.';
        case 'media-error':
            return 'Media error. Attempting recovery...';
        case 'unrecoverable':
            return 'Unrecoverable player error.';
        case 'unsupported-format':
            return 'Failed to load video source. Format may be unsupported.';
    }
}

export function HlsPlayerDemo() {
    return (
        <div className="w-full max-w-md">
            <HlsPlayer
                src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
                autoPlay={false}
                enableViewportAutoPlay={false}
                streamingErrorTitle="Streaming Error"
                retryLabel="Retry Stream"
                liveLabel="Live"
                gifLabel="GIF"
                renderErrorMessage={renderErrorMessage}
            />
        </div>
    );
}

'use client';

import { HlsPlayer } from '@dimensiondev/ui/HlsPlayer';

export function HlsPlayerDemo() {
    return (
        <div className="w-full max-w-md">
            <HlsPlayer
                src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
                autoPlay={false}
                enableViewportAutoPlay={false}
            />
        </div>
    );
}

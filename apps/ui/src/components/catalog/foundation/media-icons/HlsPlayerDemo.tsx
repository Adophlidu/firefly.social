'use client';

import { HlsPlayer } from '@dimensiondev/ui/HlsPlayer';

// enableViewportAutoPlay is off so it doesn't fight the catalog scroll; autoPlay
// (default) then starts it muted on manifest parse. The poster gives a visible
// frame during load and if muted autoplay is rejected — without it, hls.js/MSE
// leaves the <video> painting nothing but black.
export function HlsPlayerDemo() {
    return (
        <div className="w-full max-w-md">
            <HlsPlayer
                src="https://stream.mux.com/VZtzUzGRv02OhRnZCxcNg49OilvolTqdnFLEqBsTwaxU.m3u8"
                poster="https://image.mux.com/VZtzUzGRv02OhRnZCxcNg49OilvolTqdnFLEqBsTwaxU/thumbnail.webp?width=640&time=8"
                enableViewportAutoPlay={false}
            />
        </div>
    );
}

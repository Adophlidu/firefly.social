'use client';

import { RedPacketIcon } from '@dimensiondev/icons/RedPacketIcon';
import { Trans } from '@lingui/react/macro';
import { Suspense } from 'react';

import { SilentErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { dynamic } from '#/esm/dynamic.js';
import type { RedPacketJSONPayload } from '#/providers/types/FireflyRedPacket.js';
import type { Post } from '#/providers/types/SocialMedia.js';

// Deferred so the red packet claim stack (wagmi config + AppKit controllers +
// Solana program client) loads only when a feed actually contains a red packet
// post, instead of shipping with every feed/profile page chunk. The card
// wrapper's min-height reserves the space while the chunk loads.
//
// `ssr: true` without `loading` gives next/dynamic no Suspense boundary of its
// own, so the lazy component's first render suspends up to the route's
// loading.tsx: the whole feed is hidden for a frame and remounted, which leaves
// framer-motion fade-ins (quoted posts) stuck at opacity 0. The local boundary
// below keeps the suspension inside this card.
const RedPacketCardContent = dynamic(
    () => import('#/components/RedPacket/RedPacketCardContent.js').then((m) => m.RedPacketCardContent),
    { ssr: true },
);

interface Props {
    payload: RedPacketJSONPayload;
    post: Post;
}

export function RedPacketCard(props: Props) {
    return (
        <div
            className="relative my-2 flex min-h-[282px] flex-col gap-3 rounded-2xl p-3 text-lightTextMain md:min-h-[398px]"
            style={{
                background:
                    'linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.8) 100%), linear-gradient(90deg, rgba(28, 104, 243, 0.2) 0%, rgba(249, 55, 55, 0.2) 100%), #FFFFFF',
            }}
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-[6px]">
                    <RedPacketIcon className="size-6" />
                    <strong className="text-base leading-5">
                        <Trans>Lucky Drop</Trans>
                    </strong>
                </div>
            </div>
            <SilentErrorBoundary>
                <Suspense fallback={null}>
                    <RedPacketCardContent {...props} />
                </Suspense>
            </SilentErrorBoundary>
        </div>
    );
}

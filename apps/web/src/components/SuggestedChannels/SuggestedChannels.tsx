import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';

import { dynamic } from '#/esm/dynamic.js';

const SuggestedChannelsCard = dynamic(
    () => import('#/components/SuggestedChannels/SuggestedChannelsCard.js').then((m) => m.SuggestedChannelsCard),
    {
        ssr: false,
        loading: () => <CardSkeleton height={160} />,
    },
);

export function SuggestedChannels() {
    return <SuggestedChannelsCard />;
}

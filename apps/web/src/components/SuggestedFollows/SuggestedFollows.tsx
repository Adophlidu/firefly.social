import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';

import { dynamic } from '#/esm/dynamic.js';

const SuggestedFollowsCard = dynamic(
    () => import('#/components/SuggestedFollows/SuggestedFollowsCard.js').then((x) => x.SuggestedFollowsCard),
    {
        ssr: false,
        loading: () => <CardSkeleton height={247} />,
    },
);

export function SuggestedFollows() {
    return <SuggestedFollowsCard />;
}

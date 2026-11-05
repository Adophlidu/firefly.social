import type { ReactNode } from 'react';

import { DefaultRightSidebarRecommendations } from '#/components/DefaultRightSidebarRecommendations.js';

interface Props {
    /** Rendered right below the ad. */
    afterAd?: ReactNode;
}

export function DefaultRightSidebarContent({ afterAd }: Props) {
    return <DefaultRightSidebarRecommendations afterAd={afterAd} />;
}

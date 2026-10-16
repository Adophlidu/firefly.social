import type { PredictionPlatform } from '@dimensiondev/enums';

import { PredictionProfileCategoryTabs } from '#/components/Prediction/PredictionProfileCategoryTabs.js';
import { PredictionProfileOverview } from '#/components/Prediction/PredictionProfileOverview.js';
import { PredictionProfilePageHeader } from '#/components/Prediction/PredictionProfilePageHeader.js';
import { PredictionProfileTabContent } from '#/components/Prediction/PredictionProfileTabContent.js';
import type { PredictionProfileDataForUI } from '#/types/prediction.js';

interface Props {
    address: string;
    platform: PredictionPlatform;
    predictionProfile: PredictionProfileDataForUI;
}

export function PredictionProfileDetailView({ address, platform, predictionProfile }: Props) {
    return (
        <div>
            <PredictionProfilePageHeader
                address={address}
                platform={platform}
                fallbackName={predictionProfile.platform_name}
            />
            <PredictionProfileOverview address={address} profile={predictionProfile} platform={platform} />
            <PredictionProfileCategoryTabs />
            <PredictionProfileTabContent platform={platform} address={address} predictionProfile={predictionProfile} />
        </div>
    );
}

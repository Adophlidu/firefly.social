'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { ShareAction } from '#/components/Actions/ShareAction.js';
import { DETAIL_HEADER_ACTION_CLASS_NAME } from '#/components/DetailHeader.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';

interface PredictionProfileShareButtonProps {
    address: string;
    platform: PredictionPlatform;
}

export const PredictionProfileShareButton = memo(function PredictionProfileShareButton({
    address,
    platform,
}: PredictionProfileShareButtonProps) {
    const shareBaseUrl = urlcat(SITE_URL, RouteResolver.betsProfile(address, { platform }));
    const shareLongUrl = useShareUrl(shareBaseUrl);
    const { register } = useShortShareUrl(shareLongUrl);

    return (
        <ShareAction
            cellType="Prediction"
            link={shareLongUrl}
            register={register}
            iconSize="lg"
            buttonClassName={DETAIL_HEADER_ACTION_CLASS_NAME}
        />
    );
});

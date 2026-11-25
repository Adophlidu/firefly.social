'use client';

import { BET_PROFILE_FOLLOW_BUTTON_ID } from '@dimensiondev/constants/static';
import type { PredictionPlatform } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { cn } from '@dimensiondev/utils/cn';
import { useEffect } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { DETAIL_HEADER_ACTION_CLASS_NAME, DetailHeader } from '#/components/DetailHeader.js';
import { PredictionProfileFollowButton } from '#/components/Prediction/PredictionProfileFollowButton.js';
import { PredictionProfileShareButton } from '#/components/Prediction/PredictionProfileShareButton.js';
import { predictionTraderToChatClientTool } from '#/helpers/toChatClientTool.js';
import { usePredictionProfileData } from '#/hooks/prediction/usePredictionProfileData.js';

interface PredictionProfilePageHeaderProps {
    address: string;
    platform: PredictionPlatform;
    fallbackName?: string;
    fallbackAvatar?: string;
}

export function PredictionProfilePageHeader({
    address,
    platform,
    fallbackName,
    fallbackAvatar,
}: PredictionProfilePageHeaderProps) {
    const { name } = usePredictionProfileData({
        address,
        platform,
        fallbackInfo: { name: fallbackName, avatar: fallbackAvatar },
    });
    const [followButtonRef, followButtonEntry] = useIntersectionObserver({
        threshold: 0.2,
        rootMargin: '-60px 0px 0px',
    });
    useEffect(() => {
        const element = document.getElementById(BET_PROFILE_FOLLOW_BUTTON_ID);
        if (element) {
            followButtonRef(element);
        }
    }, [followButtonRef]);

    const showFollowButton = !!followButtonEntry && !followButtonEntry.isIntersecting;

    return (
        <DetailHeader
            title={name && showFollowButton ? name : null}
            actions={
                <>
                    <div className={cn('mr-2', !showFollowButton ? 'pointer-events-none opacity-0' : '')}>
                        <PredictionProfileFollowButton address={address} platform={platform} />
                    </div>
                    <AskChatButton
                        kind="predictionTrader"
                        pageContext
                        getTool={() => predictionTraderToChatClientTool(platform, address)}
                        buttonClassName={DETAIL_HEADER_ACTION_CLASS_NAME}
                    />
                    <PredictionProfileShareButton address={address} platform={platform} />
                </>
            }
        />
    );
}

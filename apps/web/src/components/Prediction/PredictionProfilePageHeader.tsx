'use client';

import { BET_PROFILE_FOLLOW_BUTTON_ID } from '@dimensiondev/constants/static';
import type { PredictionPlatform } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { classNames } from '@dimensiondev/utils/classNames';
import { useEffect } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { Comeback } from '#/components/Comeback.js';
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
        <div className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-line bg-primaryBottom px-4">
            <div className="flex min-w-0 items-center gap-2">
                <Comeback className="cursor-pointer text-lightMain" />
                {name && showFollowButton ? (
                    <span className="min-w-0 truncate text-xl font-black text-main">{name}</span>
                ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-3">
                <div className={classNames(!showFollowButton ? 'pointer-events-none opacity-0' : '')}>
                    <PredictionProfileFollowButton address={address} platform={platform} />
                </div>
                <AskChatButton
                    kind="predictionTrader"
                    getTool={() => predictionTraderToChatClientTool(platform, address)}
                    buttonClassName="size-auto"
                />
                <PredictionProfileShareButton address={address} platform={platform} />
            </div>
        </div>
    );
}

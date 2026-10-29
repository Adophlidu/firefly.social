'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { predictionEventToChatClientTool } from '#/helpers/toChatClientTool.js';

interface PredictionEventAskChatButtonProps {
    platform: PredictionPlatform;
    eventId: string;
    isMulti: boolean;
}

export const PredictionEventAskChatButton = memo(function PredictionEventAskChatButton({
    platform,
    eventId,
    isMulti,
}: PredictionEventAskChatButtonProps) {
    return (
        <AskChatButton
            kind="predictionEvent"
            getTool={() => predictionEventToChatClientTool(platform, eventId, isMulti)}
            // Same box as the Bookmark IconButton next to it.
            buttonClassName="text-lightMain transition-colors hover:bg-lightBg hover:text-main active:scale-100 active:bg-lightBg"
        />
    );
});

'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { DETAIL_HEADER_ACTION_CLASS_NAME } from '#/components/DetailHeader.js';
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
            pageContext
            getTool={() => predictionEventToChatClientTool(platform, eventId, isMulti)}
            buttonClassName={DETAIL_HEADER_ACTION_CLASS_NAME}
        />
    );
});

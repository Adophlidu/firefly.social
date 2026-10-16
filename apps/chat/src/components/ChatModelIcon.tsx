'use client';

import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { ScaleIcon } from '@dimensiondev/icons/ScaleIcon';
import { memo } from 'react';

import { CHAT_MODEL_IDS, type ChatModelId } from '#/lib/models.js';

const MODEL_ICONS = {
    [CHAT_MODEL_IDS.sol]: LightbulbIcon,
    [CHAT_MODEL_IDS.luna]: ScaleIcon,
    [CHAT_MODEL_IDS.deepseekFlash]: LightningIcon,
} as const satisfies Record<ChatModelId, typeof LightbulbIcon>;

interface ChatModelIconProps {
    modelId: ChatModelId;
    width?: number;
    height?: number;
    className?: string;
}

export const ChatModelIcon = memo(function ChatModelIcon({
    modelId,
    width = 16,
    height = 16,
    className,
}: ChatModelIconProps) {
    const Icon = MODEL_ICONS[modelId];
    return <Icon width={width} height={height} className={className} />;
});

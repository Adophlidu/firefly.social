'use client';

import { BoltIcon, LightBulbIcon, ScaleIcon } from '@heroicons/react/24/outline';
import { memo } from 'react';

import type { ChatModelId } from '#/lib/models.js';

const MODEL_ICONS = {
    Terra: LightBulbIcon,
    Luna: ScaleIcon,
    'DeepSeek V4 Flash': BoltIcon,
} as const satisfies Record<ChatModelId, typeof LightBulbIcon>;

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

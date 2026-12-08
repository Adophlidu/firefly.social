'use client';

import { FaceSmileIcon } from '@dimensiondev/icons/FaceSmileIcon';
import { EmojiPicker } from '@dimensiondev/ui/EmojiPicker';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo, useState } from 'react';

export const EmojiPickerDemo = memo(function EmojiPickerDemo({ theme }: { theme: 'light' | 'dark' }) {
    const [emoji, setEmoji] = useState('🙂');

    return (
        <div className="flex items-center gap-3">
            <EmojiPicker theme={theme} label="Emoji" touchTarget="compact" onSelect={setEmoji}>
                <Tooltip content="Emoji" placement="top">
                    <FaceSmileIcon className="cursor-pointer text-main" width={24} height={24} />
                </Tooltip>
            </EmojiPicker>
            <span className="text-2xl">{emoji}</span>
        </div>
    );
});

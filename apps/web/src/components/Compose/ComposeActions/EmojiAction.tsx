'use client';

import { FaceSmileIcon } from '@dimensiondev/icons/FaceSmileIcon';
import { EmojiPicker } from '@dimensiondev/ui/EmojiPicker';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { $getRoot, $getSelection } from 'lexical';
import { memo } from 'react';

import { writeChars } from '#/helpers/chars.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { captureEmojiClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export const EmojiAction = memo(function EmojiAction() {
    const isDarkMode = useIsDarkMode();
    const [editor] = useLexicalComposerContext();
    const { updateChars } = useComposeStateStore();

    return (
        <EmojiPicker
            theme={isDarkMode ? 'dark' : 'light'}
            label={t`Emoji`}
            touchTarget="compact"
            onOpen={() => {
                void captureEmojiClickEvent();
            }}
            onSelect={(emoji) => {
                editor.update(() => {
                    const selection = $getSelection();
                    if (!selection) {
                        const root = $getRoot();
                        root.selectEnd();

                        const selection = $getSelection();
                        selection?.insertText(emoji);
                    }
                    selection?.insertText(emoji);
                });

                updateChars((chars) => writeChars(chars, emoji));
            }}
        >
            <Tooltip content={<Trans>Emoji</Trans>} placement="top">
                <FaceSmileIcon className="size-5 cursor-pointer text-second" />
            </Tooltip>
        </EmojiPicker>
    );
});

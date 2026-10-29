'use client';

import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { type ChatTokenTarget, tokenToChatClientTool } from '#/helpers/toChatClientTool.js';

export const TokenAskChatButton = memo(function TokenAskChatButton(props: ChatTokenTarget) {
    return (
        <AskChatButton
            kind="token"
            getTool={() => tokenToChatClientTool(props)}
            buttonClassName="text-lightMain transition-colors hover:bg-lightBg hover:text-main active:scale-100 active:bg-lightBg"
        />
    );
});

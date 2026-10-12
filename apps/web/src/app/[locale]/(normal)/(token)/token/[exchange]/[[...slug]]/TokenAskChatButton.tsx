'use client';

import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { type ChatTokenTarget, tokenToChatClientTool } from '#/helpers/toChatClientTool.js';

export const TokenAskChatButton = memo(function TokenAskChatButton(props: ChatTokenTarget) {
    return (
        <AskChatButton
            kind="token"
            getTool={() => tokenToChatClientTool(props)}
            buttonClassName="bg-primaryBottom dark:bg-white dark:bg-opacity-[0.08]"
        />
    );
});

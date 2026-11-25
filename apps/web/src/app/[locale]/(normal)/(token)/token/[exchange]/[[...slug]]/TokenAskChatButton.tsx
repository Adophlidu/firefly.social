'use client';

import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { DETAIL_HEADER_ACTION_CLASS_NAME } from '#/components/DetailHeader.js';
import { type ChatTokenTarget, tokenToChatClientTool } from '#/helpers/toChatClientTool.js';

export const TokenAskChatButton = memo(function TokenAskChatButton(props: ChatTokenTarget) {
    return (
        <AskChatButton
            kind="token"
            pageContext
            getTool={() => tokenToChatClientTool(props)}
            buttonClassName={DETAIL_HEADER_ACTION_CLASS_NAME}
        />
    );
});

import { HashtagNode } from '@lexical/hashtag';
import { AutoLinkNode, LinkNode } from '@lexical/link';
import type { InitialConfigType } from '@lexical/react/LexicalComposer.js';

import { MentionNode } from '#/components/Lexical/nodes/MentionsNode.js';

/** Lexical config shared by the compose modal and the inline composer. */
export const composerConfig: InitialConfigType = {
    namespace: 'composer',
    theme: {
        link: 'text-highlight',
        hashtag: 'text-highlight',
        mention: 'text-highlight',
    },
    nodes: [MentionNode, HashtagNode, AutoLinkNode, LinkNode],
    editorState: null,
    onError: () => {},
};

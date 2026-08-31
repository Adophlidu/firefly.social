import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { resolveValue } from '@dimensiondev/utils/resolveValue';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import type { Link, Root, Text } from 'mdast';
import flatMap from 'unist-util-flatmap';

import {
    BSKY_MENTION_REGEX,
    FARCASTER_MENTION_REGEX,
    LENS_MENTION_REGEX,
    TWITTER_MENTION_REGEX,
} from '#/constants/regexp.js';

type Node = Link | Text;

export function splitTextChildren(regex: RegExp, text: string): Node[] {
    // A mention must start the text or follow whitespace. Without this guard an "@handle"
    // embedded in a URL or path (e.g. "paragraph.com/@designchannel") is mis-parsed as a
    // mention and fires a profile lookup that 404s. Mirrors CHANNEL_REGEX's `(^|\s)` boundary.
    const matches = [...text.matchAll(regex)].filter((match) => {
        const prevChar = match.index > 0 ? text[match.index - 1] : undefined;
        return prevChar === undefined || /\s/.test(prevChar);
    });
    if (!matches.length) {
        return [{ type: 'text', value: text }];
    }
    const newChildren: Node[] = [];
    let lastIndex = 0;
    for (const match of matches) {
        if (match.index > lastIndex) {
            newChildren.push({
                type: 'text',
                value: text.substring(lastIndex, match.index),
            });
        }
        newChildren.push({
            type: 'link',
            title: match[0],
            url: `@${match[1]}`,
            children: [{ type: 'text', value: match[0] }],
        });
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        newChildren.push({
            type: 'text',
            value: text.substring(lastIndex),
        });
    }
    return newChildren;
}

export function MentionPlugin(source?: SocialSource) {
    const regex = resolveValue(() => {
        if (!source) return new RegExp(FARCASTER_MENTION_REGEX);

        switch (source) {
            case Source.Bsky:
                return BSKY_MENTION_REGEX;
            case Source.Lens:
                return LENS_MENTION_REGEX;
            case Source.Twitter:
                return TWITTER_MENTION_REGEX;
            case Source.Farcaster:
                return new RegExp(FARCASTER_MENTION_REGEX);
            default:
                safeUnreachable(source);
                return new RegExp(FARCASTER_MENTION_REGEX);
        }
    });
    return () => {
        return (ast: Root) => {
            flatMap(ast, (node, _index, parent) => {
                if (node.type !== 'text') return [node];
                // Skip text inside link nodes to prevent nested <a> tags
                if (parent?.type === 'link') return [node];
                return splitTextChildren(regex, node.value);
            });
            return ast;
        };
    };
}

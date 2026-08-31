import { describe, expect, it } from 'vitest';

import { splitTextChildren } from '#/components/Markup/plugins/MentionPlugin.js';
import { FARCASTER_MENTION_REGEX } from '#/constants/regexp.js';

const mention = (title: string, handle: string) => ({
    type: 'link',
    title,
    url: `@${handle}`,
    children: [{ type: 'text', value: title }],
});

describe('MentionPlugin splitTextChildren', () => {
    it('links a mention at the start of the text', () => {
        expect(splitTextChildren(new RegExp(FARCASTER_MENTION_REGEX), '@dwr says hi')).toEqual([
            mention('@dwr', 'dwr'),
            { type: 'text', value: ' says hi' },
        ]);
    });

    it('links a mention that follows whitespace', () => {
        expect(splitTextChildren(new RegExp(FARCASTER_MENTION_REGEX), 'cc @dwr')).toEqual([
            { type: 'text', value: 'cc ' },
            mention('@dwr', 'dwr'),
        ]);
    });

    it('does not treat an @handle embedded in a URL as a mention (FW-8156)', () => {
        const text = 'Design Channel Publication: paragraph.com/@designchannel';
        expect(splitTextChildren(new RegExp(FARCASTER_MENTION_REGEX), text)).toEqual([{ type: 'text', value: text }]);
    });

    it('does not treat an @handle glued to a word as a mention', () => {
        const text = 'email:foo@bar';
        expect(splitTextChildren(new RegExp(FARCASTER_MENTION_REGEX), text)).toEqual([{ type: 'text', value: text }]);
    });
});

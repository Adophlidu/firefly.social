import { CharTag, FireflyPlatform } from '@dimensiondev/enums';
import type { ComposeMention } from '@dimensiondev/iframe-bridge';
import { describe, expect, test } from 'vitest';

import { FIREFLY_MENTION } from '#/constants/mentions.js';
import { applyComposeMentions } from '#/helpers/applyComposeMentions.js';
import type { MentionChars } from '#/types/chars.js';

function mentionsOf(chars: ReturnType<typeof applyComposeMentions>) {
    return (Array.isArray(chars) ? chars : []).filter(
        (x): x is MentionChars => typeof x !== 'string' && x.tag === CharTag.MENTION,
    );
}

const friendMention: ComposeMention = {
    content: '@binrui',
    profiles: [
        {
            platform_id: '0xabc',
            platform: FireflyPlatform.Lens,
            handle: 'binrui',
            name: 'binrui',
            hit: true,
            score: 0,
        },
        {
            platform_id: '123',
            platform: FireflyPlatform.Farcaster,
            handle: 'binrui.eth',
            name: 'binrui',
            hit: true,
            score: 0,
        },
    ],
};

describe('applyComposeMentions', () => {
    test('falls back to official-handle binding when no mentions are sent', () => {
        const chars = applyComposeMentions('cc @thefireflyapp', undefined);
        expect(mentionsOf(chars)[0]?.profiles).toBe(FIREFLY_MENTION.profiles);
    });

    test('splices a cross-at friend mention out of the compose text', () => {
        const chars = applyComposeMentions('Merry Christmas @binrui 🎄 see Firefly!', [friendMention]);

        expect(chars).toEqual([
            'Merry Christmas ',
            {
                tag: CharTag.MENTION,
                visible: true,
                content: '@binrui',
                profiles: friendMention.profiles,
            },
            ' 🎄 see Firefly!',
        ]);
    });

    test('keeps official handles in the surrounding text', () => {
        const chars = applyComposeMentions('Hi @binrui via @thefireflyapp', [friendMention]);
        const mentions = mentionsOf(chars);

        expect(mentions).toHaveLength(2);
        expect(mentions[0].content).toBe('@binrui');
        expect(mentions[0].profiles).toEqual(friendMention.profiles);
        expect(mentions[1].content).toBe('@thefireflyapp');
        expect(mentions[1].profiles).toBe(FIREFLY_MENTION.profiles);
    });

    test('ignores mentions with no usable social profiles', () => {
        expect(
            applyComposeMentions('hi @ghost', [
                {
                    content: '@ghost',
                    profiles: [
                        { platform_id: '1', platform: 'wallet', handle: 'ghost', name: 'g', hit: true, score: 0 },
                    ],
                },
            ]),
        ).toBe('hi @ghost');
    });
});

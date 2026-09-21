import { CharTag, FireflyPlatform } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { FIREFLY_MENTION, ORB_MENTION } from '#/constants/mentions.js';
import { transformComposeTextToChars } from '#/helpers/transformComposeTextToChars.js';
import type { MentionChars } from '#/types/chars.js';

function mentionsOf(chars: ReturnType<typeof transformComposeTextToChars>) {
    return (Array.isArray(chars) ? chars : []).filter(
        (x): x is MentionChars => typeof x !== 'string' && x.tag === CharTag.MENTION,
    );
}

describe('transformComposeTextToChars', () => {
    test('returns the text untouched when it has no known handle', () => {
        expect(transformComposeTextToChars('hello @someone')).toBe('hello @someone');
    });

    test('turns the hotpot share handles into mentions and keeps the surrounding text', () => {
        const chars = transformComposeTextToChars('from @thefireflyapp & @orbclub — Who is in?');

        expect(chars).toEqual([
            'from ',
            { ...FIREFLY_MENTION, content: '@thefireflyapp' },
            ' & ',
            { ...ORB_MENTION, content: '@orbclub' },
            ' — Who is in?',
        ]);
    });

    test('still resolves Orb written as its X handle', () => {
        const [mention] = mentionsOf(transformComposeTextToChars('cc @orb_club now'));

        expect(mention.content).toBe('@orb_club');
        expect(mention.profiles).toBe(ORB_MENTION.profiles);
    });

    test('keeps resolving the short @firefly form, case-insensitively', () => {
        const [mention] = mentionsOf(transformComposeTextToChars('hi @Firefly!'));

        expect(mention.content).toBe('@Firefly');
        expect(mention.profiles).toBe(FIREFLY_MENTION.profiles);
    });

    test.each(['@fireflyapp', '@firefly.social', '@thefireflyapp2', '@orbclub_fans', '@orb_club_fans'])(
        'does not treat %s as a known handle',
        (handle) => {
            expect(transformComposeTextToChars(`cc ${handle} now`)).toBe(`cc ${handle} now`);
        },
    );

    test('Orb resolves to its own handle on X, Lens and Farcaster', () => {
        const handles = Object.fromEntries(ORB_MENTION.profiles.map((x) => [x.platform, x.handle]));

        expect(handles).toEqual({
            [FireflyPlatform.Twitter]: 'orb_club',
            [FireflyPlatform.Lens]: 'orb_club',
            [FireflyPlatform.Farcaster]: 'orbclub',
        });
    });
});

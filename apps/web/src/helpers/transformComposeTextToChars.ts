import { FIREFLY_MENTION, ORB_MENTION } from '#/constants/mentions.js';
import type { Chars, MentionChars } from '#/types/chars.js';

// Keyed by lowercase handle. `@firefly` is the short form; `@thefireflyapp` is Firefly's X handle.
// `@orb_club` is Orb's X handle, the spelling hotpot used before `@orbclub`.
const MENTIONS: Record<string, MentionChars> = {
    firefly: FIREFLY_MENTION,
    thefireflyapp: FIREFLY_MENTION,
    orbclub: ORB_MENTION,
    orb_club: ORB_MENTION,
};

const MENTION_IN_TEXT_RE = /@(firefly|thefireflyapp|orbclub|orb_club)(?![A-Za-z0-9_./-])/gi;

/**
 * Turn known handles in plain text into mentions carrying each platform's own handle, so a cross
 * post mentions the right account on every platform instead of a literal `@thefireflyapp`.
 */
export function transformComposeTextToChars(text: string): Chars {
    const matches = Array.from(text.matchAll(MENTION_IN_TEXT_RE));
    if (!matches.length) return text;

    const result: Array<string | MentionChars> = [];
    let lastIndex = 0;

    for (const match of matches) {
        if (match.index === undefined) continue;
        if (match.index > lastIndex) {
            result.push(text.slice(lastIndex, match.index));
        }
        result.push({
            ...MENTIONS[match[1].toLowerCase()],
            content: match[0],
        });
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
        result.push(text.slice(lastIndex));
    }

    return result;
}

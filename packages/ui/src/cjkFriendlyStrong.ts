/** Let asterisk strong emphasis close after punctuation when CJK prose surrounds it without whitespace. */

import { attention } from 'micromark-core-commonmark';
import { unicodePunctuation } from 'micromark-util-character';
import { classifyCharacter } from 'micromark-util-classify-character';
import { codes, constants } from 'micromark-util-symbol';
import type { Construct, Extension, State, Tokenizer } from 'micromark-util-types';
import type { Plugin } from 'unified';

const CJK_CHARACTER = new RegExp(
    [
        '\\p{Script_Extensions=Han}',
        '\\p{Script_Extensions=Hiragana}',
        '\\p{Script_Extensions=Katakana}',
        '\\p{Script_Extensions=Hangul}',
        '\\p{Script_Extensions=Bopomofo}',
        // Fullwidth punctuation such as ：！？） is Common script
        '[\\u3000-\\u303f\\uff00-\\uffef]',
    ].join('|'),
    'u',
);

function isCjkCharacter(code: number | null): boolean {
    return code !== null && code >= 0 && CJK_CHARACTER.test(String.fromCodePoint(code));
}

const tokenizeCjkFriendlyAttention: Tokenizer = function (effects, ok, nok) {
    const configuredAttentionMarkers = this.parser.constructs.attentionMarkers.null;
    if (configuredAttentionMarkers === undefined) {
        throw new Error('micromark CommonMark attention markers are unavailable');
    }
    const attentionMarkers = configuredAttentionMarkers;
    const previous = this.previous;
    const before = classifyCharacter(previous);
    let marker: number | null = codes.eof;

    return start;

    function start(code: number | null): State | undefined {
        if (code !== codes.asterisk) return nok(code);
        marker = code;
        effects.enter('attentionSequence');
        return inside(code);
    }

    function inside(code: number | null): State | undefined {
        if (code === marker) {
            effects.consume(code);
            return inside;
        }

        const token = effects.exit('attentionSequence');
        const after = classifyCharacter(code);
        const open =
            !after ||
            (after === constants.characterGroupPunctuation && Boolean(before)) ||
            attentionMarkers.includes(code);
        const commonMarkClose =
            !before ||
            (before === constants.characterGroupPunctuation && Boolean(after)) ||
            attentionMarkers.includes(previous);
        const markerCount = token.end.offset - token.start.offset;
        const cjkStrongClose =
            markerCount >= 2 && unicodePunctuation(previous) && (isCjkCharacter(previous) || isCjkCharacter(code));
        const close = commonMarkClose || cjkStrongClose;

        token._open = open;
        token._close = close;
        return ok(code);
    }
};

const cjkFriendlyAttention: Construct = {
    name: 'cjkFriendlyAttention',
    resolveAll: attention.resolveAll,
    tokenize: tokenizeCjkFriendlyAttention,
};

const cjkFriendlyStrongExtension: Extension = {
    text: { [codes.asterisk]: cjkFriendlyAttention },
};

/**
 * Extend CommonMark asterisk strong emphasis for punctuation-delimited CJK
 * prose, as a micromark syntax extension.
 */
export function cjkFriendlyStrong(): Extension {
    return cjkFriendlyStrongExtension;
}

/** Register {@link cjkFriendlyStrong} on a remark processor (react-markdown / unified). */
export const remarkCjkFriendlyStrong: Plugin = function remarkCjkFriendlyStrong() {
    const data = this.data() as { micromarkExtensions?: Extension[] };
    const micromarkExtensions = data.micromarkExtensions ?? [];
    micromarkExtensions.push(cjkFriendlyStrong());
    data.micromarkExtensions = micromarkExtensions;
};

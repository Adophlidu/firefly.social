const SEPARATOR = /[\s#:-]/;

/**
 * A card name without the set name it repeats, for layouts that show the set on its own line:
 * `('Lost Origin #177 Rotom V', 'Lost Origin')` → `'#177 Rotom V'`. The set name must lead the card
 * name (case-insensitive) and be followed by a space, `#`, `-` or `:`; a `-` or `:` separator is
 * dropped with the spaces around it, a `#` stays as part of the card number. Returns `name`
 * unchanged when it does not start with the set name or nothing would be left.
 */
export function getCardDisplayName(name: string, setName: string | null | undefined): string {
    const prefix = setName?.trim();
    if (!prefix || name.length <= prefix.length) return name;
    if (name.slice(0, prefix.length).toLowerCase() !== prefix.toLowerCase()) return name;
    if (!SEPARATOR.test(name.charAt(prefix.length))) return name;

    const rest = name
        .slice(prefix.length)
        .replace(/^[\s:-]+/, '')
        .trim();
    return rest || name;
}

/** A graded slab's full name: grader, grade, year and set, then `#<number> <character>`. */
const GRADED_NAME = /^(?:PSA|BGS|CGC|SGC|TAG)\s.*\s#\S/i;

/**
 * A card name split into the two lines the design shows: the series (grey) and the short name
 * (bold). With a set name the card name starts with, the set is the series. Otherwise a graded slab's
 * full name (`PSA 8 NM-MT 2023 Pokémon Japanese SV1S-Scarlet ex #90 Starly`, as the user cards, card
 * and activity reads send it) is split before its last ` #`, whatever other set line the read has.
 * Anything else keeps its name as the title, under the set name when there is one.
 */
export function splitCardName(
    name: string,
    setName: string | null | undefined,
): { series: string | null; title: string } {
    const set = setName?.trim() || null;
    const title = getCardDisplayName(name, set);
    if (set && title !== name) return { series: set, title };
    if (GRADED_NAME.test(name)) {
        const index = name.lastIndexOf(' #');
        return { series: name.slice(0, index).trim(), title: name.slice(index + 1).trim() };
    }
    return { series: set, title: name };
}

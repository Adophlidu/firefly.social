import { Locale } from '@dimensiondev/enums';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

/** A supported locale as-is; anything else is read as a BCP 47 language tag (e.g. `zh-HK`). */
export function resolveLocale(locale: string | undefined): Locale {
    if (!locale) return Locale.en;
    return Object.values(Locale).includes(locale as Locale) ? (locale as Locale) : resolveLanguageLocale(locale);
}

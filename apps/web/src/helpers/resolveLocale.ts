import { Locale } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { isValidEnumValue } from '@dimensiondev/utils/isValidEnumValue';
import { resolveLanguageLocale } from '@dimensiondev/utils/resolveLanguageLocale';

export function resolveLocale(locale: string): Locale {
    return isValidEnumValue(locale, Locale) ? (locale as Locale) : resolveLanguageLocale(bom.navigator?.language);
}

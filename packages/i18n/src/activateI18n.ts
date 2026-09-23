import type { Locale } from '@dimensiondev/enums';
import { type I18n, i18n as i18nCore } from '@lingui/core';

/** Activates the module-scope @lingui/core singleton so `t`/`msg` core macros resolve outside React too. */
export function activateI18n(locale: Locale, i18n: I18n): I18n {
    i18nCore.loadAndActivate({
        locale,
        locales: [locale],
        messages: i18n.messages,
    });

    return i18n;
}

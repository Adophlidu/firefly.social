import { i18n } from '@lingui/core';

/**
 * Activate the Lingui singleton with an empty catalog. The vitest config compiles the Lingui
 * macros for real (unlike apps/web, which stubs them), so `t` and `msg` reach `i18n._` and would
 * otherwise throw "Attempted to call a translation function without setting a locale". With no
 * messages loaded every lookup falls back to its source string, which is what assertions expect.
 */
i18n.loadAndActivate({ locale: 'en', messages: {} });

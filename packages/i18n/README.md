# @dimensiondev/i18n

Lingui bootstrap shared by the Firefly apps (web, chat, dm, hotpot). Source-exported: import each helper by path, e.g. `@dimensiondev/i18n/createCatalogLoader`.

- `createI18nInstance(locale, messages)`: one instance per locale, with `locales: [locale]` so Intl formatting uses that locale.
- `activateI18n(locale, i18n)`: activates the `@lingui/core` singleton that core macros (`t`, `msg`) read.
- `createCatalogLoader(loaders)`: memoized lazy loader for client code; each app supplies its own `import('#/locales/...')` loaders so catalogs stay in per-locale chunks.
- `createI18nInstances(catalogs)`: every locale up front, for server code.
- `resolveLocale(value)`: narrows a route param or cookie value to a `Locale`, defaulting to English.

Catalogs, locale detection and the React provider stay in each app: they differ per app (cookie source, language switcher, SSR strategy).

/**
 * Evaluated before `@openuidev/react-lang` (see `reactLang.ts`). In a
 * development build that package auto-mounts an inspect widget which it
 * downloads from a CDN at an unpinned version and runs in the page. Its
 * bootstrap skips itself when this flag is already set.
 */
(globalThis as Record<symbol, unknown>)[Symbol.for('openui.devtools.autoMount')] = true;

export {};

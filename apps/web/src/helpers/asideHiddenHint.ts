/**
 * The viewport band the app shell folds its expanded sidebar in: wide enough for the desktop
 * navigation rail (md, 619px — tailwind.config.cjs) but not for the right aside, which joins at
 * min-[1024px] ((normal)/layout.tsx). iPad portrait and narrow desktop windows sit in it.
 * `AppShell` renders the route's `expanded` mode as `compact` there, mirroring the perps shell.
 *
 * The upper bound negates the aside's own breakpoint as a Level 4 media condition, so no
 * fractional viewport width can fall between the aside appearing and the fold lifting. Do not
 * spell it as the parenthesised `(not all and (min-width: 1024px))`: engines bind that `not` to
 * `all` alone and the condition is always false, while Tailwind's `max-*` variants get away with
 * their `not all and ...` form only because it sits at the top of the query, not inside parens.
 */
export const ASIDE_HIDDEN_HINT_MEDIA_QUERY = '(min-width: 619px) and (not (min-width: 1024px))';

/**
 * Pre-paint inline script for `apps/web/src/app/root-document.tsx`. It mirrors the band onto
 * `<html data-aside-hidden>` so the CSS in globals.css can hold the shell in its compact shape
 * before hydration makes the same fold in AppShell. The viewport is only known on the client,
 * so this stays client-side; AppShell remains the source of truth after hydration.
 * Keep the string deterministic: its CSP hash below must stay stable.
 */
export const ASIDE_HIDDEN_HINT_INIT_SCRIPT = `(function(){try{if(matchMedia('${ASIDE_HIDDEN_HINT_MEDIA_QUERY}').matches){document.documentElement.dataset.asideHidden=''}}catch(e){}})();`;

/**
 * sha256 of ASIDE_HIDDEN_HINT_INIT_SCRIPT, in the `script-src` source form.
 * `apps/web/src/proxy/handlers/cspHandler.ts` consumes it; the test in
 * `apps/web/tests/helpers/asideHiddenHint.test.ts` recomputes it from the script.
 */
export const ASIDE_HIDDEN_HINT_INIT_SCRIPT_CSP_HASH = "'sha256-eXcQvjPauo9xkEJ7fbdwUkxtpfImSq2qkoRN7swQOeg='";

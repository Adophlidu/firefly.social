import { SiteCookies, type ThemeMode } from '@dimensiondev/enums';

export const THEME_STORAGE_KEY = 'global-theme-state';
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

/** `<meta name="theme-color">` values — keep the pre-paint script and the hydrated app in lockstep. */
export const THEME_COLOR_DARK = '#030303';
export const THEME_COLOR_LIGHT = '#ffffff';

const ROOT_CLASS_COOKIE_RE = new RegExp(`(?:^|;\\s*)${SiteCookies.FireflyRootClass}=([^;]*)`);

export interface ThemeSources {
    themeMode: ThemeMode | undefined;
    rootClass: string;
    isDarkOS: boolean;
}

/** Reads `firefly_root_class` from a raw `Cookie` header or `document.cookie`. */
export function readRootClassFromCookie(cookie: string): string {
    const match = cookie.match(ROOT_CLASS_COOKIE_RE);
    if (!match?.[1]) return '';

    try {
        return decodeURIComponent(match[1]);
    } catch {
        return match[1];
    }
}

export function normalizeRootClass(value: string | undefined | null): 'dark' | 'light' | undefined {
    return value === 'dark' || value === 'light' ? value : undefined;
}

/** Reads the zustand/jotai persist payload apps/web writes to `global-theme-state`. */
export function readPersistedThemeMode(storage?: Pick<Storage, 'getItem'>): ThemeMode | undefined {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? null : localStorage);
        const raw = store?.getItem(THEME_STORAGE_KEY);
        if (!raw) return undefined;
        const parsed = JSON.parse(raw) as { state?: { themeMode?: ThemeMode } };
        const mode = parsed.state?.themeMode;
        return mode === 'light' || mode === 'dark' || mode === 'default' ? mode : undefined;
    } catch {
        return undefined;
    }
}

export function readIsDarkOS(matchMedia?: (query: string) => { matches: boolean }): boolean {
    const media = matchMedia ?? (typeof window === 'undefined' ? undefined : window.matchMedia.bind(window));
    return media?.(PREFERS_DARK_QUERY).matches ?? false;
}

export function readThemeSources(input?: {
    cookie?: string;
    storage?: Pick<Storage, 'getItem'>;
    matchMedia?: (query: string) => { matches: boolean };
}): ThemeSources {
    const cookie = input?.cookie ?? (typeof document === 'undefined' ? '' : document.cookie);
    return {
        themeMode: readPersistedThemeMode(input?.storage),
        rootClass: readRootClassFromCookie(cookie),
        isDarkOS: readIsDarkOS(input?.matchMedia),
    };
}

export function resolveIsDarkMode(themeMode: ThemeMode | undefined, rootClass: string, isDarkOS: boolean) {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    if (themeMode === 'default') return isDarkOS;
    if (rootClass) return rootClass === 'dark';
    return isDarkOS;
}

interface ThemeRoot {
    classList: { add(...tokens: string[]): void; remove(...tokens: string[]): void };
}

export function applyDocumentThemeClass(
    isDark: boolean,
    root: ThemeRoot = document.documentElement,
    options?: { embedded?: boolean },
) {
    const theme = isDark ? 'dark' : 'light';
    root.classList.remove(theme === 'dark' ? 'light' : 'dark');
    root.classList.add(theme);
    if (options?.embedded) root.classList.add('embedded');
}

export function createThemeInitScript(options?: { markEmbedded?: boolean; syncThemeColor?: boolean }): string {
    const embeddedLine = options?.markEmbedded
        ? `if (window.self !== window.top) document.documentElement.classList.add('embedded');\n`
        : '';
    // Patch <meta name="theme-color"> in the same pre-paint pass so the mobile
    // browser chrome does not flash the static light color on reload. Create the
    // tag when it is missing — React metadata hoisting may order it after this
    // in-place script, so querySelector alone is not reliable.
    const themeColorLine = options?.syncThemeColor
        ? `var mc = document.querySelector('meta[name="theme-color"]');\n    if (!mc) { mc = document.createElement('meta'); mc.setAttribute('name', 'theme-color'); document.head.appendChild(mc); }\n    mc.setAttribute('content', d ? '${THEME_COLOR_DARK}' : '${THEME_COLOR_LIGHT}');\n`
        : '';
    return `(function(){
    var t;
    try {
        var s = localStorage.getItem('${THEME_STORAGE_KEY}');
        var m = s ? JSON.parse(s) : null;
        t = m && m.state && m.state.themeMode;
    } catch (e) {
        console.error('Error getting theme mode from localStorage', e.message);
    }
    var c = document.cookie.match(/(?:^|;\\s*)${SiteCookies.FireflyRootClass}=([^;]*)/);
    var r = c ? decodeURIComponent(c[1]) : '';
    var o = window.matchMedia && window.matchMedia('${PREFERS_DARK_QUERY}').matches;
    var d = t === 'dark' || (t === 'default' && o) || (!t && (r ? r === 'dark' : o));
    document.documentElement.classList.remove(d ? 'light' : 'dark');
    document.documentElement.classList.add(d ? 'dark' : 'light');
    ${themeColorLine}${embeddedLine}})();`;
}

export const THEME_INIT_SCRIPT = createThemeInitScript();
export const EMBEDDED_THEME_INIT_SCRIPT = createThemeInitScript({ markEmbedded: true });
// apps/web: also syncs <meta name="theme-color"> pre-paint. Keep the CSP hash in
// apps/web/src/proxy/handlers/cspHandler.ts in sync when this string changes.
export const WEB_THEME_INIT_SCRIPT = createThemeInitScript({ syncThemeColor: true });

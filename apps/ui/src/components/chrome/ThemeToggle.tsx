'use client';

import { MoonIcon } from '@dimensiondev/icons/MoonIcon';
import { SunIcon } from '@dimensiondev/icons/SunIcon';
import { memo, useEffect, useState } from 'react';

function readTheme(): 'light' | 'dark' {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export const ThemeToggle = memo(function ThemeToggle() {
    const [theme, setTheme] = useState<'light' | 'dark'>('light');

    // The pre-hydration inline script (see layout.tsx) sets html's class from a cookie
    // before React ever runs, so the real theme is only knowable client-side post-mount.
    useEffect(() => {
        setTheme(readTheme());
    }, []);

    const next = theme === 'dark' ? 'light' : 'dark';

    return (
        <button
            type="button"
            aria-label={next === 'dark' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="rounded-lg border border-secondaryLine p-1.5 text-second transition-colors hover:border-fireflyBrand hover:text-main"
            onClick={() => {
                document.documentElement.classList.remove('light', 'dark');
                document.documentElement.classList.add(next);
                document.cookie = `firefly_root_class=${next}; path=/; max-age=31536000`;
                setTheme(next);
            }}
        >
            {theme === 'dark' ? (
                <SunIcon className="size-5" aria-hidden />
            ) : (
                <MoonIcon className="size-5" aria-hidden />
            )}
        </button>
    );
});

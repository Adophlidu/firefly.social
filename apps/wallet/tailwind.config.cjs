const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');
const sharedTheme = require('@dimensiondev/design/tailwind/theme.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
        './src/modals/**/*.{js,ts,jsx,tsx,mdx}',
        './src/routes/**/*.{js,ts,jsx,tsx,mdx}',
        '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
    ],
    safelist: ['!bg-warn', 'link-overlay'],
    theme: {
        extend: {
            colors: {
                ...sharedColors,
                // apps/wallet-only: shadcn/ui HSL tokens (see @layer base in src/globals.css)
                primary: 'hsl(var(--primary))',
                background: 'hsl(var(--background))',
                ring: 'hsl(var(--ring))',
                // apps/wallet-only: unified page background (see :root --page-bg in src/styles/ui-v2.css)
                pageBg: 'rgb(var(--page-bg) / <alpha-value>)',
                // apps/wallet-only: UI v2 surface scale (see src/styles/ui-v2.css)
                'ui-v2-surface-background': 'rgb(var(--ui-v2-surface-background) / <alpha-value>)',
                'ui-v2-surface-base': 'rgb(var(--ui-v2-surface-base) / <alpha-value>)',
                'ui-v2-surface-neutral': 'rgb(var(--ui-v2-surface-neutral) / <alpha-value>)',
                'ui-v2-surface-elevated': 'rgb(var(--ui-v2-surface-elevated) / <alpha-value>)',
                'ui-v2-text-primary': 'rgb(var(--ui-v2-text-primary) / <alpha-value>)',
                'ui-v2-text-secondary': 'rgb(var(--ui-v2-text-secondary) / <alpha-value>)',
                'ui-v2-text-tertiary': 'rgb(var(--ui-v2-text-tertiary) / <alpha-value>)',
                'ui-v2-text-disabled': 'rgb(var(--ui-v2-text-disabled) / <alpha-value>)',
                'ui-v2-text-subdued': 'rgb(var(--ui-v2-text-subdued) / <alpha-value>)',
                'ui-v2-text-accent': 'rgb(var(--ui-v2-text-accent) / <alpha-value>)',
                'ui-v2-text-inverse': 'rgb(var(--ui-v2-text-inverse) / <alpha-value>)',
                'ui-v2-text-success': 'rgb(var(--ui-v2-text-success) / <alpha-value>)',
                'ui-v2-text-danger': 'rgb(var(--ui-v2-text-danger) / <alpha-value>)',
                'ui-v2-border-subtle': 'rgb(var(--ui-v2-border-subtle) / <alpha-value>)',
                'ui-v2-border-inverse': 'rgb(var(--ui-v2-border-inverse) / <alpha-value>)',
                'ui-v2-action-primary': 'rgb(var(--ui-v2-action-primary) / <alpha-value>)',
                'ui-v2-action-neutral': 'rgb(var(--ui-v2-action-neutral) / <alpha-value>)',
                'ui-v2-text-on-primary': 'rgb(var(--ui-v2-text-on-primary) / <alpha-value>)',
                'ui-v2-text-on-brand': 'rgb(var(--ui-v2-text-on-brand) / <alpha-value>)',
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
            },
            boxShadow: {
                send: '0px 0px 20px 0px #0000000D',
                popover: '0px 0px 16px 0px #65778633',
                messageShadow: '0px 0px 16px 0px rgba(101, 119, 134, 0.20)',
                accountCardShadowLight: '0px 0px 20px 0px rgba(0, 0, 0, 0.05)',
                accountCardShadowDark: '0px 0px 20px 0px rgba(255, 255, 255, 0.12)',
                lightS3: '0px 10px 24px 0px rgba(0, 0, 0, 0.06)',
                inputDanger: '0 0 0 3px rgba(255, 53, 69, 0.20)',
                primary: '0px 0px 20px 0px rgba(0, 0, 0, 0.05)',
                primaryDark: '0px 0px 20px rgba(255, 255, 255, 0.12)',
                lensCard: '4px 4px 4px 0px rgb(var(--color-lens-primary))',
                farcasterCard: '4px 4px 4px 0px rgb(var(--color-farcaster-primary))',
                bskyCard: '4px 4px 4px 0px rgb(var(--color-bsky-primary))',
                xCard: '4px 4px 4px 0px rgb(var(--color-main))',
                lightHighlightCard: '4px 4px 4px 0px rgb(var(--color-light-highlight))',
                dangerCard: '4px 4px 4px 0px rgb(var(--color-danger))',
                popup3: '0 4px 32px 0 rgba(0, 0, 0, 0.15)',
            },
            fontFamily: {
                inter: ['var(--font-inter)'],
                bedstead: ['Bedstead'],
            },
            fontWeight: {
                inherit: 'inherit',
            },
            fontSize: {
                ...sharedTheme.fontSize,
            },
            opacity: {
                ...sharedTheme.opacity,
            },
            zIndex: {
                ...sharedTheme.zIndex,
                1: '1',
                navbar: 'var(--z-navbar, 37)',
                banner: 'var(--z-banner, 38)',
                menu: 'var(--z-menu, 39)',
                modal: '40',
            },
        },
        // please apply the same value in src/hooks/useMediaQuery.ts
        screens: {
            sm: '320px',
            md: '619px',
            lg: '1280px',
        },
    },
    plugins: [require('@tailwindcss/forms'), require('tailwindcss-safe-area'), require('tailwindcss-animate')],
};

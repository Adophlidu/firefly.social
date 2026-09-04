const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
        './src/modals/**/*.{js,ts,jsx,tsx,mdx}',
        '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
    ],
    safelist: ['!bg-warn', 'link-overlay'],
    theme: {
        extend: {
            colors: {
                ...sharedColors,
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
            },
            fontFamily: {
                inter: ['var(--font-inter)'],
            },
            fontWeight: {
                inherit: 'inherit',
            },
            fontSize: {
                medium: '0.9375rem',
            },
            zIndex: {
                1: '1',
                navbar: 'var(--z-navbar, 37)',
                banner: 'var(--z-banner, 38)',
                menu: 'var(--z-menu, 41)',
                modal: '40',
            },
            keyframes: {
                'price-flash': {
                    '0%, 50%, 100%': { opacity: '1' },
                    '25%, 75%': { opacity: '0.35' },
                },
            },
            animation: {
                'price-flash': 'price-flash 1s ease-in-out',
            },
        },
        // please apply the same value in packages/hooks/src/useMediaQuery.ts
        screens: {
            sm: '320px',
            md: '619px',
            lg: '1280px',
        },
    },
    plugins: [require('@tailwindcss/forms'), require('tailwindcss-safe-area')],
};

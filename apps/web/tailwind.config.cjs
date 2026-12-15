const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');
const sharedTheme = require('@dimensiondev/design/tailwind/theme.cjs');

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
                // Isolated palette for the firefly-hotpot-iframe promo page only.
                // Namespaced (not `brand`) so it never collides with shared tokens.
                hotpot: {
                    red: '#CE261E',
                    darkred: '#96140E',
                    deepred: '#6D0B06',
                    cream: '#FFF8EB',
                    parchment: '#FBEED6',
                    border: '#1A1818',
                    orange: '#FF7A00',
                    yellow: '#FFC837',
                    lime: '#7ED957',
                    purple: '#8C52FF',
                },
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
                // firefly-hotpot-iframe comic shadows.
                hotpotComicSm: '3px 3px 0px #1A1818',
                hotpotComic: '5px 5px 0px #1A1818',
                hotpotComicLg: '8px 8px 0px #1A1818',
                hotpotComicXl: '12px 12px 0px #1A1818',
                hotpotComicHover: '2px 2px 0px #1A1818',
            },
            fontFamily: {
                inter: ['var(--font-inter)'],
                // firefly-hotpot-iframe comic fonts. Namespaced so `font-mono` etc.
                // elsewhere in the app keep their default value.
                hotpotBungee: ['var(--font-hotpot-bungee)', 'cursive'],
                hotpotChango: ['var(--font-hotpot-chango)', 'cursive'],
                hotpotFredoka: ['var(--font-hotpot-fredoka)', 'sans-serif'],
                hotpotHans: ['var(--font-hotpot-noto-sans-sc)', 'sans-serif'],
                hotpotMono: ['var(--font-hotpot-space-mono)', 'monospace'],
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
                menu: 'var(--z-menu, 41)',
                modal: '40',
            },
            keyframes: {
                'price-flash': {
                    '0%, 50%, 100%': { opacity: '1' },
                    '25%, 75%': { opacity: '0.35' },
                },
                // The Cards home ticker: the list holds its items twice, so half its width is one loop.
                'cards-marquee': {
                    from: { transform: 'translateX(0)' },
                    to: { transform: 'translateX(-50%)' },
                },
            },
            animation: {
                'price-flash': 'price-flash 1s ease-in-out',
                'cards-marquee': 'cards-marquee var(--cards-marquee-duration, 60s) linear infinite',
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

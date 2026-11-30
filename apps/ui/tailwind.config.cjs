const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');
const sharedTheme = require('@dimensiondev/design/tailwind/theme.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './src/app/**/*.{js,ts,jsx,tsx}',
        './src/catalog/**/*.{js,ts,jsx,tsx}',
        './src/components/**/*.{js,ts,jsx,tsx}',
        '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
    ],
    theme: {
        // Same breakpoints as apps/web / apps/chat — a 390px phone preview sits
        // below `md`, matching production mobile styles inside the iframe.
        screens: {
            sm: '320px',
            md: '619px',
            lg: '1280px',
        },
        extend: {
            colors: {
                ...sharedColors,
            },
            fontFamily: {
                inter: ['var(--font-inter)'],
            },
            fontSize: {
                ...sharedTheme.fontSize,
            },
            boxShadow: {
                popover: '0px 0px 16px 0px #65778633',
                // Same value as apps/web; the shared hover cards use it in dark mode.
                primaryDark: '0px 0px 20px rgba(255, 255, 255, 0.12)',
            },
            opacity: {
                ...sharedTheme.opacity,
            },
            zIndex: {
                ...sharedTheme.zIndex,
                modal: '40',
            },
        },
    },
    plugins: [],
};

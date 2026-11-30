const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');
const sharedTheme = require('@dimensiondev/design/tailwind/theme.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: [
        './src/app/**/*.{js,ts,jsx,tsx}',
        './src/components/**/*.{js,ts,jsx,tsx}',
        '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
    ],
    theme: {
        extend: {
            colors: {
                ...sharedColors,
            },
            boxShadow: {
                popover: '0px 0px 16px 0px #65778633',
            },
            fontFamily: {
                inter: ['var(--font-inter)', 'sans-serif'],
            },
            fontSize: {
                ...sharedTheme.fontSize,
            },
            opacity: {
                ...sharedTheme.opacity,
            },
            zIndex: {
                ...sharedTheme.zIndex,
                // MenuGroup uses z-menu. Without this key the class is never generated, so a
                // z-10 control on a card paints over an open filter or sort menu.
                menu: 'var(--z-menu, 41)',
                modal: '40',
            },
        },
        screens: {
            sm: '320px',
            md: '619px',
            lg: '1280px',
        },
    },
    plugins: [require('@tailwindcss/forms')],
};

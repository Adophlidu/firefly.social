const sharedColors = require('@dimensiondev/design/tailwind/colors.cjs');
const sharedTheme = require('@dimensiondev/design/tailwind/theme.cjs');

/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: 'class',
    content: ['./src/**/*.{js,ts,jsx,tsx}', '../../packages/ui/src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                ...sharedColors,
            },
            boxShadow: {
                popover: '0px 0px 16px 0px #65778633',
            },
            fontSize: {
                ...sharedTheme.fontSize,
            },
            opacity: {
                ...sharedTheme.opacity,
            },
            zIndex: {
                ...sharedTheme.zIndex,
                modal: '40',
                // Above `modal`, matching apps/web: MenuGroup's panel has to paint over the
                // anchored GIF picker, which shares its rect.
                menu: '41',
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

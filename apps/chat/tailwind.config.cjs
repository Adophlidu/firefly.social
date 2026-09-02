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
                main: 'rgb(var(--color-main) / <alpha-value>)',
                link: 'rgb(var(--color-link) / <alpha-value>)',
                primaryBottom: 'rgb(var(--color-bottom) / <alpha-value>)',
                lightBottom: 'var(--m-light-bottom)',
                darkBottom: 'var(--color-dark-bottom)',
                danger: 'rgb(var(--color-danger) / <alpha-value>)',
                warn: 'rgb(var(--color-warn) / <alpha-value>)',
                secondary: 'var(--color-secondary)',
                second: 'var(--color-second)',
                bg: 'var(--color-bg)',
                primary: 'hsl(var(--primary))',
                third: 'var(--color-third)',
                line: 'var(--color-line)',
                secondaryLine: 'var(--color-line2)',
                lightMain: 'var(--color-light-main)',
                lightBg: 'var(--color-light-bg)',
                input: 'var(--color-input)',
                success: 'rgb(var(--color-success) / <alpha-value>)',
                fail: 'rgb(var(--color-fail) / <alpha-value>)',
                fireflyBrand: 'var(--color-firefly-brand)',
            },
            boxShadow: {
                popover: '0px 0px 16px 0px #65778633',
            },
            fontSize: {
                medium: '0.9375rem',
            },
            zIndex: {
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

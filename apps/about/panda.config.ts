import { defineConfig, defineGlobalStyles, defineKeyframes } from '@pandacss/dev';

const globalCss = defineGlobalStyles({
    '*': {
        boxSizing: 'border-box',
    },
    'html, body': {
        margin: 0,
        padding: 0,
        bg: 'token(colors.bgBase)',
        color: 'token(colors.textMain)',
        fontFamily: 'token(fonts.body)',
        fontWeight: 300,
        // NOTE: the document line-height is intentionally NOT set here. Panda's
        // `lineHeights.normal` token resolves to 1.5, so any value routed through
        // the token system loosens every line vs. the design. The literal CSS
        // keyword `normal` (~1.2) is applied in globals.css as an unlayered rule
        // so it beats Park UI's reset (`line-height: 1.5`) without token mapping.
    },
});

const keyframes = defineKeyframes({
    'ff-float': {
        '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
        '50%': { transform: 'translateY(-14px) rotate(1.5deg)' },
    },
    // gentle vertical bounce for decorative sprites around the phone mockup
    'ff-bounce': {
        '0%, 100%': { transform: 'translateY(0)' },
        '50%': { transform: 'translateY(-10px)' },
    },
    'ff-drift': {
        '0%, 100%': { transform: 'translate(0,0) scale(1)' },
        '50%': { transform: 'translate(30px,-20px) scale(1.08)' },
    },
    'ff-drift2': {
        '0%, 100%': { transform: 'translate(0,0) scale(1)' },
        '50%': { transform: 'translate(-26px,24px) scale(1.1)' },
    },
    'ff-spark': {
        '0%, 100%': { opacity: '0.25' },
        '50%': { opacity: '0.9' },
    },
    'ff-marquee': {
        from: { transform: 'translateX(0)' },
        to: { transform: 'translateX(-50%)' },
    },
    // crossfade for the phone screen carousel (one stacked image visible at a time)
    'ff-screen': {
        '0%': { opacity: '0' },
        '6%': { opacity: '1' },
        '28%': { opacity: '1' },
        '34%': { opacity: '0' },
        '100%': { opacity: '0' },
    },
    // claim button loading spinner
    'ff-spin': {
        to: { transform: 'rotate(360deg)' },
    },
    // ── phone preview entrance + demo animations ───────────────────────────
    // expanding ripple ring under the demo touch indicator
    'ff-touch-tap': {
        '0%': { transform: 'scale(0.5)', opacity: '0.55' },
        '100%': { transform: 'scale(1.9)', opacity: '0' },
    },
    // bottom sheet / keyboard slide up from the bottom edge
    'ff-sheet-up': {
        from: { transform: 'translateY(100%)' },
        to: { transform: 'translateY(0)' },
    },
    // bottom sheet / keyboard slide back down on exit
    'ff-sheet-down': {
        from: { transform: 'translateY(0)' },
        to: { transform: 'translateY(100%)' },
    },
    // backdrop / generic fade
    'ff-fade-in': {
        from: { opacity: '0' },
        to: { opacity: '1' },
    },
    'ff-fade-out': {
        from: { opacity: '1' },
        to: { opacity: '0' },
    },
    // toast drops in from the top
    'ff-toast-in': {
        from: { opacity: '0', transform: 'translateY(-12px) scale(0.96)' },
        to: { opacity: '1', transform: 'translateY(0) scale(1)' },
    },
    // list rows / cards rise into place (used with staggered delays)
    'ff-rise': {
        from: { opacity: '0', transform: 'translateY(12px)' },
        to: { opacity: '1', transform: 'translateY(0)' },
    },
    // popovers / pills scale-fade in
    'ff-pop': {
        from: { opacity: '0', transform: 'scale(0.92)' },
        to: { opacity: '1', transform: 'scale(1)' },
    },
    // success check: pop with a slight overshoot
    'ff-check-pop': {
        '0%': { opacity: '0', transform: 'scale(0.3)' },
        '60%': { opacity: '1', transform: 'scale(1.12)' },
        '100%': { opacity: '1', transform: 'scale(1)' },
    },
    // chart line draw-on (paths use pathLength=1 + strokeDasharray=1)
    'ff-draw': {
        from: { strokeDashoffset: '1' },
        to: { strokeDashoffset: '0' },
    },
    // centered modal rises + scales in / drops + scales out
    'ff-modal-in': {
        from: { opacity: '0', transform: 'translateY(28px) scale(0.95)' },
        to: { opacity: '1', transform: 'translateY(0) scale(1)' },
    },
    'ff-modal-out': {
        from: { opacity: '1', transform: 'translateY(0) scale(1)' },
        to: { opacity: '0', transform: 'translateY(20px) scale(0.96)' },
    },
    // toast slides back up + fades on exit
    'ff-toast-out': {
        from: { opacity: '1', transform: 'translateY(0) scale(1)' },
        to: { opacity: '0', transform: 'translateY(-12px) scale(0.96)' },
    },
    // reward banner slides down into place / slides back up on exit
    'ff-banner-in': {
        from: { opacity: '0', transform: 'translateY(-100%)' },
        to: { opacity: '1', transform: 'translateY(0)' },
    },
    'ff-banner-out': {
        from: { opacity: '1', transform: 'translateY(0)' },
        to: { opacity: '0', transform: 'translateY(-100%)' },
    },
    // confetti pieces fall + spin (per-piece drift/colour/delay set inline)
    'ff-confetti': {
        '0%': { transform: 'translateY(-12%) rotate(0deg)', opacity: '1' },
        '100%': { transform: 'translateY(440px) rotate(720deg)', opacity: '0.85' },
    },
    // detail page push navigation (slide in from the right / back out)
    'ff-push-in': {
        from: { transform: 'translateX(100%)' },
        to: { transform: 'translateX(0)' },
    },
    'ff-push-out': {
        from: { transform: 'translateX(0)' },
        to: { transform: 'translateX(100%)' },
    },
});

export default defineConfig({
    preflight: true,
    presets: ['@pandacss/preset-base', '@park-ui/panda-preset'],
    include: ['./src/components/**/*.{ts,tsx,js,jsx}', './src/app/**/*.{ts,tsx,js,jsx}'],
    exclude: [],
    // Generated into src/ with .js files so it resolves through the `#/*` import alias under NodeNext.
    outdir: 'src/styled-system',
    outExtension: 'js',
    importMap: {
        css: '#/styled-system/css/index.js',
        recipes: '#/styled-system/recipes/index.js',
        patterns: '#/styled-system/patterns/index.js',
        jsx: '#/styled-system/jsx/index.js',
    },
    jsxFramework: 'react',
    theme: {
        extend: {
            breakpoints: {
                // Hero + phone preview: mobile layout below 920px (see DESKTOP_MIN_WIDTH).
                desktop: '920px',
            },
            keyframes,
            tokens: {
                sizes: {
                    maxW: { value: '1440px' },
                },
                fonts: {
                    body: { value: 'var(--font-space-grotesk), sans-serif' },
                    mono: { value: 'var(--font-jetbrains-mono), monospace' },
                },
                colors: {
                    bgBase: { value: '#08050f' },
                    textMain: { value: '#f3eefb' },
                    textMuted: { value: '#c4b9da' },
                    textSubtle: { value: '#b9aed4' },
                    textFaint: { value: '#897ba8' },
                    accentPink: { value: '#e84bd6' },
                    accentPinkSoft: { value: '#f06ce0' },
                    accentPurple: { value: '#7c6bff' },
                    accentPurpleDeep: { value: '#5b4bff' },
                    accentPurpleSoft: { value: '#8b7bff' },
                    accentGreen: { value: '#36e29b' },
                },
            },
            semanticTokens: {
                colors: {
                    gradientBrand: {
                        value: 'linear-gradient(100deg, {colors.accentPink}, {colors.accentPurple})',
                    },
                },
            },
        },
    },
    globalCss,
});

import { styled } from '#/styled-system/jsx/index.js';

const gradientBase = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    fontSize: '15px',
    fontWeight: '600',
    lineHeight: '1',
    color: '#fff',
    py: '15px',
    px: '34px',
    rounded: '999px',
    cursor: 'pointer',
    border: 'none',
    whiteSpace: 'nowrap',
    textDecoration: 'none',
    backgroundImage: 'linear-gradient(100deg,#e84bd6,#7c6bff)',
    boxShadow: '0 6px 22px rgba(124,107,255,0.4)',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease',
    _hover: { transform: 'translateY(-2px)', boxShadow: '0 10px 30px rgba(124,107,255,0.5)' },
} as const;

export const GradientButton = styled('button', { base: gradientBase });

/** Brand gradient pill link, matching the nav's Launch App button. */
export const GradientLink = styled('a', { base: gradientBase });

import type { ReactNode } from 'react';

import { styled } from '#/styled-system/jsx/index.js';

const AppleIcon = () => (
    <svg width="24" height="29" viewBox="0 0 24 29" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
            d="M19.8226 15.2235C19.8367 14.1503 20.1287 13.098 20.6714 12.1646C21.214 11.2311 21.9897 10.4469 22.9262 9.88472C22.3313 9.05517 21.5464 8.37247 20.6339 7.89087C19.7215 7.40926 18.7065 7.14201 17.6697 7.11034C15.4581 6.88369 13.3141 8.40237 12.187 8.40237C11.0382 8.40237 9.30303 7.13284 7.4345 7.17037C6.22589 7.20849 5.04801 7.55162 4.01561 8.16632C2.98322 8.78101 2.13152 9.64632 1.54351 10.6779C-1.00358 14.9834 0.896324 21.311 3.33626 24.7912C4.55702 26.4954 5.98373 28.399 7.85058 28.3315C9.67739 28.2575 10.3597 27.1942 12.5648 27.1942C14.7494 27.1942 15.3895 28.3315 17.2943 28.2885C19.2545 28.2575 20.4896 26.5768 21.6675 24.8565C22.5446 23.6422 23.2196 22.3002 23.6673 20.8801C22.5285 20.4098 21.5566 19.6227 20.8729 18.6168C20.1892 17.6109 19.8239 16.4307 19.8226 15.2235Z"
            fill="white"
        />
        <path
            d="M16.225 4.82157C17.2939 3.56891 17.8204 1.95883 17.6929 0.333252C16.06 0.500691 14.5517 1.26261 13.4684 2.46721C12.9388 3.05568 12.5331 3.7403 12.2747 4.48193C12.0162 5.22355 11.91 6.00763 11.9621 6.78935C12.7789 6.79756 13.5869 6.62473 14.3253 6.28388C15.0637 5.94303 15.7132 5.44304 16.225 4.82157Z"
            fill="white"
        />
    </svg>
);

const GooglePlayIcon = () => (
    <svg width="25" height="29" viewBox="0 0 25 29" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
            d="M11.7729 13.705L0.438477 26.0066C0.439541 26.0088 0.439541 26.012 0.440606 26.0142C0.788718 27.35 1.98103 28.333 3.3969 28.333C3.96325 28.333 4.49447 28.1762 4.9501 27.9019L4.9863 27.8801L17.744 20.3522L11.7729 13.705Z"
            fill="#EA4335"
        />
        <path
            d="M23.2392 11.6103L23.2285 11.6026L17.7205 8.33782L11.5151 13.9846L17.7428 20.351L23.2211 17.1188C24.1813 16.5875 24.8339 15.5522 24.8339 14.3591C24.8339 13.1725 24.1909 12.1426 23.2392 11.6103Z"
            fill="#FBBC04"
        />
        <path
            d="M0.438312 2.65855C0.37018 2.91546 0.333984 3.18545 0.333984 3.46414V25.2021C0.333984 25.4808 0.37018 25.7508 0.439376 26.0066L12.1624 14.0196L0.438312 2.65855Z"
            fill="#4285F4"
        />
        <path
            d="M11.8565 14.3329L17.7223 8.33557L4.97942 0.780417C4.51633 0.496283 3.97554 0.332988 3.39748 0.332988C1.98161 0.332988 0.787165 1.31821 0.439052 2.65505C0.439052 2.65614 0.437988 2.65723 0.437988 2.65832L11.8565 14.3329Z"
            fill="#34A853"
        />
    </svg>
);

const StoreLink = styled('a', {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        whiteSpace: 'nowrap',
        gap: { base: '8px', md: '10px' },
        flexShrink: 0,
        fontSize: { base: '14px', md: '16px' },
        fontWeight: '400',
        color: 'textMain',
        textDecoration: 'none',
        py: { base: '12px', md: '15px' },
        px: { base: '14px', md: '26px' },
        rounded: '14px',
        bg: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.14)',
        transition: 'transform 0.15s ease, background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
        _hover: {
            transform: 'translateY(-2px)',
            bg: 'rgba(255,255,255,0.12)',
            borderColor: 'rgba(124,107,255,0.45)',
            boxShadow: '0 8px 24px rgba(124,107,255,0.25)',
        },
    },
});

type AppDownloadButtonProps = {
    store: 'apple' | 'google';
    href: string;
};

const COPY: Record<AppDownloadButtonProps['store'], { icon: ReactNode; eyebrow: string; label: string }> = {
    apple: { icon: <AppleIcon />, eyebrow: 'Download on the', label: 'App Store' },
    google: { icon: <GooglePlayIcon />, eyebrow: 'Get it on', label: 'Google Play' },
};

export function AppDownloadButton({ store, href }: AppDownloadButtonProps) {
    const { icon, eyebrow, label } = COPY[store];
    return (
        <StoreLink href={href}>
            {icon}
            <styled.span display="flex" flexDirection="column" lineHeight="1.05" textAlign="left" whiteSpace="nowrap">
                <styled.span fontSize="10px" fontWeight="600" opacity="0.7" whiteSpace="nowrap">
                    {eyebrow}
                </styled.span>
                <styled.span whiteSpace="nowrap">{label}</styled.span>
            </styled.span>
        </StoreLink>
    );
}

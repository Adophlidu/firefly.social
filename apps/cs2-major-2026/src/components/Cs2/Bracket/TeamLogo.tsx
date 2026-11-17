import { cn } from '@dimensiondev/utils/cn';

interface TeamLogoProps {
    logo: string | null;
    name: string;
    size?: number;
    className?: string;
}

/** Shield placeholder for a slot whose team is not decided yet. */
function PlaceholderShield({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M12 2.5 4 5.5v6.2c0 4.6 3.3 8.6 8 9.8 4.7-1.2 8-5.2 8-9.8V5.5l-8-3Z"
                fill="#1e293b"
                stroke="#475569"
                strokeWidth={1.2}
            />
            <path d="M12 6v11M8 9h8" stroke="#475569" strokeWidth={1.2} strokeLinecap="round" />
        </svg>
    );
}

export function TeamLogo({ logo, name, size = 20, className }: TeamLogoProps) {
    if (!logo) {
        return (
            <span className={cn('inline-flex shrink-0', className)}>
                <PlaceholderShield size={size} />
            </span>
        );
    }
    return (
        // eslint-disable-next-line @next/next/no-img-element -- PandaScore CDN logos, small and already sized.
        <img
            src={logo}
            alt={name}
            width={size}
            height={size}
            loading="lazy"
            className={cn('shrink-0 object-contain', className)}
        />
    );
}

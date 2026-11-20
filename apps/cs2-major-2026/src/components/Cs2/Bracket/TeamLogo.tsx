import { cn } from '@dimensiondev/utils/cn';

/**
 * PandaScore team ids whose only logo is black (the `lightmode` asset), which
 * disappears on the dark bracket. Inverted to white. 3218 = Ninjas in Pyjamas.
 */
const DARK_LOGO_TEAM_IDS = new Set([3218]);

interface TeamLogoProps {
    teamId?: number | null;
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

export function TeamLogo({ teamId, logo, name, size = 20, className }: TeamLogoProps) {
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
            className={cn(
                'shrink-0 object-contain',
                teamId && DARK_LOGO_TEAM_IDS.has(teamId) ? 'invert' : null,
                className,
            )}
        />
    );
}

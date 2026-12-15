import { memo } from 'react';

interface BrandMarkProps {
    /** Signed-in account; the Firefly Wrapped mark is shown without one. */
    name: string | null;
    avatarUrl: string | null;
}

export const BrandMark = memo(function BrandMark({ name, avatarUrl }: BrandMarkProps) {
    if (name) {
        return (
            <div className="brand">
                {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="brand-avatar" src={avatarUrl} alt="" />
                ) : (
                    <span className="brand-avatar" aria-hidden>
                        {name.charAt(0).toUpperCase()}
                    </span>
                )}
                <span>{name}</span>
            </div>
        );
    }

    return (
        <div className="brand">
            <svg viewBox="0 0 32 32" aria-hidden>
                <circle cx="16" cy="16" r="14" fill="#FFE23D" stroke="#120A2A" strokeWidth="2.5" />
                <path d="M9 20c3-9 11-9 14 0" fill="none" stroke="#6B2CFF" strokeWidth="3" strokeLinecap="round" />
                <circle cx="16" cy="11" r="3" fill="#FF3D9A" stroke="#120A2A" strokeWidth="2" />
            </svg>
            <span>FIREFLY WRAPPED</span>
        </div>
    );
});

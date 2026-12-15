import { memo } from 'react';

/** One big Christmas bulb whose glass cycles through the light-string colors while the review loads. */
export const BulbLoader = memo(function BulbLoader() {
    return (
        <svg className="bulb-loader" viewBox="0 0 60 92" aria-hidden>
            <line x1="30" y1="0" x2="30" y2="12" stroke="#120A2A" strokeWidth="3" />
            <path
                className="bulb-glass"
                d="M21 26 C5 38 7 72 30 88 C53 72 55 38 39 26 Z"
                stroke="#120A2A"
                strokeWidth="3"
                strokeLinejoin="round"
            />
            <ellipse cx="22" cy="46" rx="4" ry="8" fill="#fff" opacity="0.55" transform="rotate(18 22 46)" />
            <rect x="19" y="10" width="22" height="18" rx="4" fill="#120A2A" />
            <rect x="23" y="14" width="14" height="2.5" rx="1.25" fill="#fff" opacity="0.35" />
            <rect x="23" y="20" width="14" height="2.5" rx="1.25" fill="#fff" opacity="0.35" />
        </svg>
    );
});

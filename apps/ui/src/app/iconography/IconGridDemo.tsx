import type { ReactNode } from 'react';

interface IconGridDemoProps {
    /** Rendered size label, e.g. `size-4 · 16px`. */
    label: string;
    /** The icon element — expected to carry a `size-*` class and use currentColor. */
    children: ReactNode;
}

// 8px grid so the 16 / 20 / 24px icon boxes land on whole cells.
const GRID_BACKGROUND =
    'repeating-linear-gradient(0deg, rgb(var(--color-line2) / 0.6) 0 1px, transparent 1px 8px),' +
    'repeating-linear-gradient(90deg, rgb(var(--color-line2) / 0.6) 0 1px, transparent 1px 8px)';

export function IconGridDemo({ label, children }: IconGridDemoProps) {
    return (
        <div className="flex flex-col items-center gap-2">
            <div
                className="flex size-24 items-center justify-center rounded-xl border border-secondaryLine bg-primaryBottom text-main"
                style={{ backgroundImage: GRID_BACKGROUND }}
            >
                {children}
            </div>
            <p className="font-mono text-[10px] text-third">{label}</p>
        </div>
    );
}

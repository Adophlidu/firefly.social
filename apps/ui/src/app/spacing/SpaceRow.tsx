interface SpaceRowProps {
    /** Tailwind spacing key, e.g. `4` → `p-4`, `gap-4`, `mt-4`. */
    step: string;
    rem: number;
}

export function SpaceRow({ step, rem }: SpaceRowProps) {
    return (
        <div className="flex items-center gap-4 border-b border-secondaryLine py-2 last:border-b-0">
            <p className="w-10 shrink-0 font-mono text-xs text-main">{step}</p>
            <p className="w-24 shrink-0 font-mono text-[10px] text-third">
                {rem}rem · {rem * 16}px
            </p>
            <div className="h-3 rounded-sm bg-fireflyBrand" style={{ width: `${rem}rem` }} />
        </div>
    );
}

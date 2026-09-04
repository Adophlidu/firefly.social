interface BreakpointRowProps {
    /** Tailwind screen key / variant prefix, e.g. `md`. */
    prefix: string;
    minWidth: number;
    /** Widest reference point in the scale, for the relative bar. */
    scaleMax: number;
    label: string;
    usage: string;
}

export function BreakpointRow({ prefix, minWidth, scaleMax, label, usage }: BreakpointRowProps) {
    return (
        <div className="border-b border-secondaryLine py-4 last:border-b-0">
            <div className="flex items-baseline justify-between gap-4">
                <p className="font-mono text-sm text-main">
                    {prefix}: <span className="text-second">min-width {minWidth}px</span>
                </p>
                <p className="text-xs text-third">{label}</p>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-thirdMain">
                <div
                    className="h-full rounded-full bg-fireflyBrand"
                    style={{ width: `${Math.round((minWidth / scaleMax) * 100)}%` }}
                />
            </div>
            <p className="mt-2 text-xs text-second">{usage}</p>
        </div>
    );
}

interface ShadowSwatchProps {
    /** Key under theme.extend.boxShadow — the `shadow-<name>` utility. */
    name: string;
    /** Raw box-shadow value, applied inline so the tile is truthful regardless of this app's Tailwind config. */
    value: string;
    usage: string;
}

export function ShadowSwatch({ name, value, usage }: ShadowSwatchProps) {
    return (
        <div className="rounded-2xl border border-line p-5">
            <div className="flex h-24 items-center justify-center rounded-xl bg-primaryBottom">
                <div className="h-14 w-full rounded-lg bg-primaryBottom" style={{ boxShadow: value }} />
            </div>
            <p className="mt-4 font-mono text-xs text-main">shadow-{name}</p>
            <p className="mt-1 break-all font-mono text-[10px] text-third">{value}</p>
            <p className="mt-1 text-xs text-second">{usage}</p>
        </div>
    );
}

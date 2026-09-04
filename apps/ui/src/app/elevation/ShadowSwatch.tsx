interface ShadowSwatchProps {
    /** Key under theme.extend.boxShadow — the `shadow-<name>` utility. */
    name: string;
    /** Raw box-shadow value, applied inline so the tile is truthful regardless of this app's Tailwind config. */
    value: string;
    usage: string;
}

export function ShadowSwatch({ name, value, usage }: ShadowSwatchProps) {
    return (
        <div className="flex h-full flex-col rounded-2xl border border-secondaryLine p-5">
            <div className="flex min-h-28 flex-1 rounded-xl bg-primaryBottom p-4">
                <div className="w-full rounded-lg bg-primaryBottom" style={{ boxShadow: value }} />
            </div>
            <p className="mt-4 font-mono text-xs text-main">shadow-{name}</p>
            <p className="mt-1 break-all font-mono text-[10px] text-third">{value}</p>
            <p className="mt-1 text-xs text-second">{usage}</p>
        </div>
    );
}

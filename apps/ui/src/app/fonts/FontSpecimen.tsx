interface FontSpecimenProps {
    name: string;
    /** The `font-family` name declared in fonts.css. */
    fontFamily: string;
    /** Generic fallback shown while the remote face loads (or when offline). */
    fallback: 'sans-serif' | 'serif' | 'monospace';
    /** TTF file names under apps/web/public/font. */
    files: string[];
    /** Weights available, e.g. "400 · 700". */
    weights: string;
    /** Where the face is consumed in apps/web. */
    usage: string;
    /** Script-appropriate specimen line. */
    sample: string;
}

export function FontSpecimen({ name, fontFamily, fallback, files, weights, usage, sample }: FontSpecimenProps) {
    const stack = `'${fontFamily}', ${fallback}`;
    return (
        <div className="overflow-hidden rounded-2xl border border-secondaryLine">
            <div className="border-b border-secondaryLine px-5 py-6" style={{ fontFamily: stack }}>
                <p className="text-2xl leading-snug text-main">{sample}</p>
                <p className="mt-2 text-2xl font-bold leading-snug text-main">{sample}</p>
            </div>
            <div className="p-4">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="font-medium text-main">{name}</p>
                    <span className="font-mono text-[10px] text-third">{weights}</span>
                </div>
                <p className="mt-1 text-xs text-second">{usage}</p>
                <ul className="mt-2 space-y-0.5">
                    {files.map((file) => (
                        <li key={file} className="font-mono text-[11px] text-third">
                            {file}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

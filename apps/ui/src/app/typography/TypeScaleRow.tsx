import { classNames } from '@dimensiondev/utils/classNames';

interface TypeScaleRowProps {
    /** Tailwind utility, e.g. `text-3xl`. Applied verbatim so the sample is truthful. */
    className: string;
    /** Resolved `font-size` / `line-height`, from the Tailwind default scale. */
    size: string;
    lineHeight: string;
    /** Where this step shows up in the Firefly product. */
    usage: string;
}

export function TypeScaleRow({ className, size, lineHeight, usage }: TypeScaleRowProps) {
    return (
        <div className="flex flex-col gap-2 border-b border-secondaryLine py-4 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-6">
            <div className="shrink-0 sm:w-40">
                <p className="font-mono text-xs text-second">{className}</p>
                <p className="mt-0.5 font-mono text-[10px] text-third">
                    {size} / {lineHeight}
                </p>
            </div>
            <p className={classNames('min-w-0 flex-1 truncate text-main', className)}>Aa The quick brown fox</p>
            <p className="shrink-0 text-xs text-second sm:w-56 sm:text-right">{usage}</p>
        </div>
    );
}

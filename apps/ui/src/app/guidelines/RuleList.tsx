import type { ReactNode } from 'react';

export interface GuidelineRule {
    title: string;
    detail: ReactNode;
}

/** The numbered rules at the top of a guideline page. */
export function RuleList({ rules }: { rules: readonly GuidelineRule[] }) {
    return (
        <ol className="mb-14 flex flex-col gap-4">
            {rules.map((rule, index) => (
                <li key={rule.title} className="grid grid-cols-[2rem_1fr] gap-x-3">
                    <span className="flex size-6 items-center justify-center rounded-md bg-lightBg font-mono text-micro font-semibold text-second">
                        {index + 1}
                    </span>
                    <div className="min-w-0">
                        <p className="font-semibold text-main">{rule.title}</p>
                        <div className="mt-1 text-sm text-second">{rule.detail}</div>
                    </div>
                </li>
            ))}
        </ol>
    );
}

/** A labelled example inside a Section: a "Do" or "Don't" caption under the specimen. */
export function Specimen({
    verdict,
    caption,
    children,
}: {
    verdict: 'do' | 'dont';
    caption: string;
    children: ReactNode;
}) {
    return (
        <figure className="flex min-w-0 flex-col gap-3">
            <div className="flex min-h-16 items-center justify-center rounded-xl border border-secondaryLine bg-primaryBottom p-4">
                {children}
            </div>
            <figcaption className="text-xs text-second">
                <span className={verdict === 'do' ? 'font-semibold text-success' : 'font-semibold text-danger'}>
                    {verdict === 'do' ? 'Do' : "Don't"}
                </span>{' '}
                {caption}
            </figcaption>
        </figure>
    );
}

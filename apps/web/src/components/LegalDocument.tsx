import type { ReactNode } from 'react';

interface LegalDocumentProps {
    title: ReactNode;
    updatedAt?: ReactNode;
    children: ReactNode;
}

// Long-form legal text (privacy policy, terms). The body is English-only on purpose.
export function LegalDocument({ title, updatedAt, children }: LegalDocumentProps) {
    return (
        <article className="flex flex-col gap-3 pb-20 pt-6 text-[16px] leading-6 [&_a]:text-highlight [&_a]:hover:underline [&_h2]:mb-1 [&_h2]:mt-6 [&_h2]:text-[18px] [&_h2]:font-bold [&_h2]:leading-7 [&_h3]:mt-2 [&_h3]:font-bold [&_li]:ml-6 [&_ul]:list-disc [&_ul]:space-y-1">
            <h1 className="text-[24px] font-bold leading-8">{title}</h1>
            {updatedAt ? <p className="mb-3 text-[18px] font-bold leading-7">{updatedAt}</p> : null}
            {children}
        </article>
    );
}

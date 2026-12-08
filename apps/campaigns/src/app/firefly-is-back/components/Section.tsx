import { memo, type ReactNode } from 'react';

interface Props {
    title: string;
    badge: string;
    children: ReactNode;
}

export const Section = memo(function Section({ title, badge, children }: Props) {
    return (
        <section className="flex flex-col items-start gap-4">
            <h2 className="font-display text-[22px] leading-7 font-semibold tracking-[-0.4px] sm:text-[28px] sm:leading-[34px]">
                {title}
            </h2>
            <p className="bg-badge rounded-full px-2 py-1 text-xs leading-4 font-semibold tracking-[0.3px]">{badge}</p>
            {children}
        </section>
    );
});

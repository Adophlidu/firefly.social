import type { ReactNode } from 'react';

interface SectionHeaderProps {
    title: string;
    /** Right-side slot — pill, tabs, link… */
    right?: ReactNode;
}

/** Anton section title + right slot, per the Figma module headers. */
export function SectionHeader({ title, right }: SectionHeaderProps) {
    return (
        <div className="flex items-end justify-between">
            <h2 className="font-anton text-[26px] leading-8 tracking-[1.04px] text-[#dee1fa] uppercase sm:text-[32px] sm:leading-9 sm:tracking-[1.28px]">
                {title}
            </h2>
            {right}
        </div>
    );
}

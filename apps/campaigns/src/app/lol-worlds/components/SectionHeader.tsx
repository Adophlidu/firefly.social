import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

interface SectionHeaderProps {
    title: string;
    /** Right-side slot — pill, tabs, link… */
    right?: ReactNode;
    /** Stack the right slot under the title on small screens. */
    stackOnMobile?: boolean;
}

/** Anton section title + right slot, per the Figma module headers. */
export function SectionHeader({ title, right, stackOnMobile = false }: SectionHeaderProps) {
    return (
        <div
            className={cn(
                'flex justify-between',
                stackOnMobile ? 'flex-col items-start gap-1 sm:flex-row sm:items-end' : 'items-end',
            )}
        >
            <h2 className="font-anton text-[26px] leading-8 tracking-[1.04px] text-[#dee1fa] uppercase sm:text-[32px] sm:leading-9 sm:tracking-[1.28px]">
                {title}
            </h2>
            {right}
        </div>
    );
}

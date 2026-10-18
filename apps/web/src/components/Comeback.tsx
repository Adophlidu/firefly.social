'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

interface ComebackProps {
    className?: string;
}

export const Comeback = memo<ComebackProps>(function Comeback({ className }) {
    const comeback = useComeBack();

    return <ArrowLeftIcon width={24} height={24} className={cn('cursor-pointer', className)} onClick={comeback} />;
});

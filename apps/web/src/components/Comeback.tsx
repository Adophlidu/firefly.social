'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

interface ComebackProps {
    className?: string;
}

export const Comeback = memo<ComebackProps>(function Comeback({ className }) {
    const comeback = useComeBack();

    return (
        <ArrowLeftIcon width={24} height={24} className={classNames('cursor-pointer', className)} onClick={comeback} />
    );
});

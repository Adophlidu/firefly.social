'use client';

import { BackButton } from '@dimensiondev/ui/BackButton';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { useComeBack } from '#/hooks/useComeback.js';

interface ComebackProps {
    className?: string;
}

export const Comeback = memo<ComebackProps>(function Comeback({ className }) {
    const comeback = useComeBack();

    // The negative margin keeps the 36px hover box from shifting the header layout.
    return <BackButton className={cn('-m-1.5', className)} onClick={comeback} />;
});

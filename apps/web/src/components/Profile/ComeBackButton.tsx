'use client';

import { BackButton } from '@dimensiondev/ui/BackButton';

import { useComeBack } from '#/hooks/useComeback.js';

export function ComeBackButton() {
    const comeback = useComeBack();
    return <BackButton size="md" className="bg-bg active:opacity-50 md:hover:opacity-60" onClick={comeback} />;
}

'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';

import { useComeBack } from '#/hooks/useComeback.js';

export function ComeBackButton() {
    const comeback = useComeBack();
    return (
        <ClickableButton
            className="inline-flex size-8 items-center justify-center rounded-lg bg-bg text-main active:opacity-50 md:hover:opacity-60"
            onClick={comeback}
        >
            <ArrowLeftIcon className="size-6 shrink-0" />
        </ClickableButton>
    );
}

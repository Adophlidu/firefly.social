'use client';

import FullLogo from '@dimensiondev/assets/logo-full.svg';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

interface ConfirmLoginLinkProps {
    title: ReactNode;
    description: ReactNode;
    onCancel: () => void;
    onContinue: () => void;
}

/** Full-page question shown before a link that carries its own credential signs in or binds. */
export function ConfirmLoginLink({ title, description, onCancel, onContinue }: ConfirmLoginLinkProps) {
    return (
        <div className="absolute inset-0 flex flex-col items-center gap-10 bg-white px-9 pt-20 text-black dark:bg-black dark:text-white md:pt-[124px]">
            <FullLogo width={240} height={240} />
            <div className="flex w-full flex-col gap-6 md:max-w-[343px]">
                <div className="flex flex-col gap-2 text-center">
                    <h1 className="text-xl font-bold">{title}</h1>
                    <p className="text-medium text-second">{description}</p>
                </div>
                <div className="flex flex-col-reverse gap-3 md:flex-row">
                    <ActionButton variant="secondary" onClick={onCancel}>
                        <Trans>Cancel</Trans>
                    </ActionButton>
                    <ActionButton onClick={onContinue}>
                        <Trans>Continue</Trans>
                    </ActionButton>
                </div>
            </div>
        </div>
    );
}

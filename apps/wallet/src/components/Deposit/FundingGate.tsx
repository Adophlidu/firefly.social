import { memo, type ReactNode } from 'react';

import { Button } from '#/components/Button.js';

interface FundingGateAction {
    label: ReactNode;
    onClick: () => void;
}

interface Props {
    /** The page's navigation bar — bet keeps its own (with the export-key button). */
    navigation: ReactNode;
    /** Root classes of the mounting page (a fixed overlay on bet, a flex child on perps). */
    className?: string;
    icon: ReactNode;
    title: ReactNode;
    description: ReactNode;
    primary: FundingGateAction;
    /** Offered once the account has a crypto-address deposit flow (#11606). */
    secondary?: FundingGateAction;
}

/**
 * The shared full-page funding gate of the bet and perps sub-accounts (#11606):
 * one icon/title/description card over the account's page, "Fund via Firefly
 * Wallet" first and "Deposit via Crypto Address" second, same layout and button
 * style on both.
 */
export const FundingGate = memo(function FundingGate({
    navigation,
    className,
    icon,
    title,
    description,
    primary,
    secondary,
}: Props) {
    return (
        <div className={className ?? 'flex min-h-0 w-full flex-1 flex-col bg-primaryBottom text-main'}>
            {navigation}
            <main className="flex min-h-0 flex-1 items-center justify-center pb-11 text-center">
                <div className="flex w-[calc(100%-2rem)] max-w-[351px] flex-col items-center gap-6 rounded-[15px] p-6">
                    <div className="flex size-[88px] items-center justify-center">{icon}</div>
                    <div className="flex w-full flex-col items-center gap-2">
                        <h1 className="text-lg font-semibold leading-none">{title}</h1>
                        <p className="max-w-[260px] text-sm font-medium leading-[18px] text-second">{description}</p>
                    </div>
                    <div className="flex w-full flex-col gap-3">
                        <Button
                            type="button"
                            variant="primary"
                            rounded
                            className="h-12 w-full text-base font-bold leading-6"
                            onClick={primary.onClick}
                        >
                            {primary.label}
                        </Button>
                        {secondary ? (
                            <Button
                                type="button"
                                variant="primary"
                                rounded
                                className="h-12 w-full text-base font-bold leading-6"
                                onClick={secondary.onClick}
                            >
                                {secondary.label}
                            </Button>
                        ) : null}
                    </div>
                </div>
            </main>
        </div>
    );
});

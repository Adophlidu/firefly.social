import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { Button } from '#/components/Button.js';
import { CardsAccountIcon } from '#/components/FireflyWallet/AccountIcon.js';
import { NavigationBar } from '#/components/NavigationBar.js';

interface Props {
    /** Shown under the description in the danger colour, with the action reading "Try again". */
    error?: ReactNode;
    actionLabel: ReactNode;
    actionDisabled?: boolean;
    onAction: () => void;
    onBack?: () => void;
}

/**
 * The page the Cards routes show instead of their content while the user has no Cards account
 * (the counterpart of `PerpsFundingGuide`): the Cards badge, one line on what Connect does and
 * the action itself; no heading, the line says it all. The same page reports an account that failed to load.
 */
export const CardsConnectGuide = memo(function CardsConnectGuide({
    error,
    actionLabel,
    actionDisabled,
    onAction,
    onBack,
}: Props) {
    return (
        <div className="flex min-h-0 w-full flex-1 flex-col bg-primaryBottom text-main">
            <NavigationBar onBack={onBack}>
                <Trans>Cards</Trans>
            </NavigationBar>
            <main className="flex min-h-0 flex-1 items-center justify-center pb-11 text-center">
                <div className="flex w-[calc(100%-2rem)] max-w-[351px] flex-col items-center gap-6 rounded-[15px] p-6">
                    <CardsAccountIcon size={88} />
                    <div className="flex w-full flex-col items-center gap-2">
                        <p className="max-w-[260px] text-sm font-medium leading-[18px] text-second">
                            <Trans>Connect to create your Cards account and start ripping packs.</Trans>
                        </p>
                        {error ? (
                            <p role="alert" className="text-sm font-medium leading-[18px] text-danger">
                                {error}
                            </p>
                        ) : null}
                    </div>
                    <Button
                        type="button"
                        variant="primary"
                        rounded
                        className="h-12 w-full text-base font-bold leading-6"
                        disabled={actionDisabled}
                        onClick={onAction}
                    >
                        {actionLabel}
                    </Button>
                </div>
            </main>
        </div>
    );
});

'use client';

import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { DialogTitle } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { type Ref, useState } from 'react';

import {
    GACHA_PRIMARY_BUTTON_CLASS,
    GACHA_SECONDARY_BUTTON_CLASS,
    GachaCardNames,
    GachaCardShowcase,
} from '#/components/Cards/Gacha/GachaCardShowcase.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type {
    GachaBuybackSuccessModalCloseResult,
    GachaBuybackSuccessModalOpenProps,
    GachaBuybackSuccessModalRefType,
} from '#/modals/GachaBuybackSuccessModal/refs.js';

interface Props {
    ref: Ref<GachaBuybackSuccessModalRefType>;
}

/** The showcase's own heading, which also names the dialog; this modal has no title bar. */
function SoldHeading({ amount }: { amount: string }) {
    return (
        <DialogTitle className="w-full text-2xl font-semibold leading-8 text-main">
            <Trans>You successfully sold the item for {amount}</Trans>
        </DialogTitle>
    );
}

export function GachaBuybackSuccessModal({ ref }: Props) {
    const [props, setProps] = useState<GachaBuybackSuccessModalOpenProps>();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'gacha-buyback-success-modal',
        onOpen: setProps,
        onClose: () => setProps(undefined),
    });

    if (!props) return null;

    const close = (result: GachaBuybackSuccessModalCloseResult) => dispatch?.close(result);
    const amount = formatUsdtBaseUnits(props.amountInUsdt);
    const price = props.packPriceLabel;

    return (
        <Modal open={open} disableDialogClose={false} onClose={() => close({ action: 'done' })}>
            <GachaCardShowcase
                card={props.card}
                onClose={() => close({ action: 'done' })}
                footer={
                    <>
                        <button
                            type="button"
                            className={cn(GACHA_SECONDARY_BUTTON_CLASS, 'md:w-[259px]')}
                            onClick={() => close({ action: 'done' })}
                        >
                            <Trans>Done</Trans>
                        </button>
                        <button
                            type="button"
                            className={cn(GACHA_PRIMARY_BUTTON_CLASS, 'md:flex-1')}
                            onClick={() => close({ action: 'ripAgain' })}
                        >
                            <Trans>Rip another pack for {price}</Trans>
                        </button>
                    </>
                }
            >
                <SoldHeading amount={amount} />
                <div className="flex w-full flex-1 flex-col justify-center">
                    <GachaCardNames setName={props.card.setName} name={props.card.name} />
                </div>
            </GachaCardShowcase>
        </Modal>
    );
}

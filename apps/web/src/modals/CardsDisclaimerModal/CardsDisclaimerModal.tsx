'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Trans } from '@lingui/react/macro';
import { type Ref, useMemo } from 'react';

import { stopPropagation } from '#/helpers/stopEvent.js';
import { useVisitorGeo } from '#/hooks/cards/useVisitorGeo.js';
import { useLocale } from '#/hooks/useLocale.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { CardsDisclaimerModalRefType } from '#/modals/CardsDisclaimerModal/refs.js';

function useVisitorCountryName(enabled: boolean) {
    const locale = useLocale();
    const { data: geo } = useVisitorGeo(enabled);
    const code = geo?.country ?? null;

    return useMemo(() => {
        if (!code) return null;

        try {
            return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
        } catch {
            return code;
        }
    }, [code, locale]);
}

function WarningIcon() {
    return (
        <svg width="43" height="39" viewBox="0 0 43 39" fill="none" aria-hidden className="text-main">
            <path
                d="M18.035 2a4 4 0 0 1 6.93 0l17.32 30a4 4 0 0 1-3.464 6H4.18a4 4 0 0 1-3.465-6L18.035 2Z"
                fill="currentColor"
            />
            <path d="M21.5 12v12" className="stroke-primaryBottom" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="21.5" cy="30.5" r="2.25" className="fill-primaryBottom" />
        </svg>
    );
}

interface Props {
    ref: Ref<CardsDisclaimerModalRefType>;
}

export function CardsDisclaimerModal({ ref }: Props) {
    const [open, dispatch] = useSingletonModal(ref, { name: 'cards-disclaimer-modal' });
    const countryName = useVisitorCountryName(open);

    const dismiss = () => dispatch?.close(false);

    return (
        <Modal open={open} onClose={dismiss} disableDialogClose={false}>
            <div
                className="relative z-10 flex max-h-[calc(100dvh-32px)] w-[576px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl bg-primaryBottom text-left shadow-popover"
                onClick={stopPropagation}
            >
                <ModalTitle title={<Trans>Legal Disclaimer</Trans>} sheetClose onClose={dismiss} />
                <div className="flex flex-col items-center gap-4 overflow-y-auto p-5 text-center text-sm font-medium leading-5 text-main">
                    <WarningIcon />
                    <p>
                        {countryName ? (
                            <Trans>
                                You are accessing this service from {countryName}. Please note that this service may be
                                subject to different regulatory requirements in your jurisdiction.
                            </Trans>
                        ) : (
                            <Trans>
                                Please note that this service may be subject to different regulatory requirements in
                                your jurisdiction.
                            </Trans>
                        )}
                    </p>
                    <p>
                        <Trans>
                            This website, the Platform, and the services provided thereon are not intended for, nor
                            offered to, individuals or entities who reside in, are citizens of, or are incorporated in:
                            the United States, Mainland China, Hong Kong, Syria, Sudan, Myanmar, the Balkans region, the
                            Democratic Republic of the Congo, Libya, Somalia, Zimbabwe, Belarus, Canada, Cuba, North
                            Korea, Iran, Russia, the United Kingdom, Venezuela, Yemen, and specific regions in Ukraine
                            and Russia, including the Crimea region, Donetsk People&apos;s Republic (DNR), Luhansk
                            People&apos;s Republic (LNR), Kherson, and Zaporizhia regions, or other restricted or
                            sanctioned jurisdictions.
                        </Trans>
                    </p>
                    <p>
                        <Trans>
                            By continuing, you acknowledge that you understand and accept the terms and conditions
                            applicable to your region, and that you are responsible for ensuring compliance with all
                            applicable laws and regulations in your jurisdiction.
                        </Trans>
                    </p>
                </div>
                <div className="p-5">
                    <button
                        type="button"
                        className="h-[52px] w-full rounded-full bg-main text-base font-medium leading-6 text-primaryBottom transition-opacity hover:opacity-90"
                        onClick={() => dispatch?.close(true)}
                    >
                        <Trans>I Understand, Continue.</Trans>
                    </button>
                </div>
            </div>
        </Modal>
    );
}

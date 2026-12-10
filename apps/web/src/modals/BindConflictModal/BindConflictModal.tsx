'use client';

import { ACCOUNT_CONFLICT_SOLUTION_URL, ACCOUNT_CONFLICT_SOLUTION_ZH_URL } from '@dimensiondev/constants/static';
import { Locale } from '@dimensiondev/enums';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertDescription, AlertTitle } from '@dimensiondev/ui/Alert';
import { Modal } from '@dimensiondev/ui/Modal';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { AbortError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import { type Ref, useEffect, useMemo, useState } from 'react';

import { Link } from '#/esm/Link.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatMaskedFireflyAccount } from '#/helpers/maskFireflyAccount.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useLocale } from '#/hooks/useLocale.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import type { BindConflictModalOpenProps, BindConflictModalRefType } from '#/modals/BindConflictModal/refs.js';
import {
    type BoundFireflyAccount,
    getBoundFireflyAccount,
} from '#/providers/firefly/endpoint/getBoundFireflyAccount.js';
import { captureAccountBindConflictActionEvent } from '#/providers/telemetry/captureAccountEvent.js';

interface Props {
    ref: Ref<BindConflictModalRefType>;
}

export function BindConflictModal({ ref }: Props) {
    const locale = useLocale();
    const [props, setProps] = useState<BindConflictModalOpenProps>();
    const [boundAccount, setBoundAccount] = useState<BoundFireflyAccount | null>(null);
    const [loadingAccount, setLoadingAccount] = useState(false);
    const [switching, setSwitching] = useState(false);

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'bind-conflict-modal',
        onOpen: (nextProps) => {
            setProps(nextProps);
            setBoundAccount(nextProps.boundAccount ?? null);
            setLoadingAccount(!nextProps.boundAccount && !!nextProps.lookup);
            setSwitching(false);
        },
        onClose: () => {
            setProps(undefined);
            setBoundAccount(null);
            setLoadingAccount(false);
            setSwitching(false);
        },
    });

    useEffect(() => {
        if (!open || !props?.lookup || props.boundAccount) return;

        const controller = new AbortController();
        setLoadingAccount(true);

        void getBoundFireflyAccount(props.lookup, controller.signal)
            .then((account) => {
                if (!controller.signal.aborted) {
                    setBoundAccount(account);
                }
            })
            .catch((error) => {
                if (AbortError.is(error)) return;
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingAccount(false);
                }
            });

        return () => controller.abort();
    }, [open, props?.boundAccount, props?.lookup]);

    const solutionUrl = useMemo(() => {
        if (locale === Locale.zhHans || locale === Locale.zhHant) {
            return ACCOUNT_CONFLICT_SOLUTION_ZH_URL;
        }
        return ACCOUNT_CONFLICT_SOLUTION_URL;
    }, [locale]);

    if (!props) return null;

    const sourceLabel = props.source === 'Wallet' ? null : resolveSourceName(props.source);
    const maskedTarget = formatMaskedFireflyAccount(boundAccount);

    const handleKeepCurrent = () => {
        if (switching) return;
        captureAccountBindConflictActionEvent(props.source, 'keep_current', true);
        dispatch?.close('keep_current');
    };

    const handleSwitch = async () => {
        if (!props.onSwitchAccount || switching) return;

        setSwitching(true);

        try {
            await props.onSwitchAccount();
            captureAccountBindConflictActionEvent(props.source, 'switch_account', false);
            dispatch?.close('switch_account');
        } catch (error) {
            if (!AbortError.is(error)) {
                enqueueMessageFromError(error, <Trans>Failed to switch account. Please try again.</Trans>);
            }
            setSwitching(false);
        }
    };

    return (
        <Modal
            open={open}
            size="sm"
            onClose={handleKeepCurrent}
            enableClose={!switching}
            disableBackdropClose={switching}
            title={<Trans>Account Already Linked</Trans>}
            panelClassName="contents"
        >
            <div className="flex min-w-0 flex-1 flex-col gap-4 break-words px-6 pb-6 pt-0 text-left">
                <p className="text-sm leading-5 text-second">
                    {props.accountLabel ? (
                        <Trans>
                            {props.accountLabel} is already linked to another Firefly account. Your current session has
                            not been changed.
                        </Trans>
                    ) : sourceLabel ? (
                        <Trans>
                            This {sourceLabel} account is already linked to another Firefly account. Your current
                            session has not been changed.
                        </Trans>
                    ) : (
                        <Trans>
                            This wallet is already linked to another Firefly account. Your current session has not been
                            changed.
                        </Trans>
                    )}
                </p>

                {loadingAccount ? (
                    <Skeleton className="h-16 w-full rounded-xl" />
                ) : (
                    <Alert variant="warn">
                        <WarningTriangleIcon />
                        {maskedTarget ? (
                            <AlertTitle>
                                <Trans>Linked to {maskedTarget}</Trans>
                            </AlertTitle>
                        ) : null}
                        <AlertDescription>
                            <Trans>
                                To connect it here, sign in to that Firefly account and disconnect it in Settings →
                                Connected accounts.
                            </Trans>{' '}
                            <Link
                                href={solutionUrl}
                                target="_blank"
                                onClick={() =>
                                    captureAccountBindConflictActionEvent(props.source, 'unbind_guide', true)
                                }
                            >
                                <Trans>How to unbind</Trans>
                            </Link>
                        </AlertDescription>
                    </Alert>
                )}

                {props.onSwitchAccount ? (
                    <p className="text-xs leading-4 text-second">
                        <Trans>
                            Or switch to that Firefly account instead. Switching will log out your current Firefly
                            account.
                        </Trans>
                    </p>
                ) : null}

                {/* Stacked full-width so localized button labels never wrap inside the 40px pill. */}
                <div className="mt-1 flex flex-col gap-2">
                    <ActionButton
                        variant="primary"
                        className="w-full flex-none"
                        disabled={switching}
                        onClick={handleKeepCurrent}
                    >
                        <Trans>Keep current account</Trans>
                    </ActionButton>
                    {props.onSwitchAccount ? (
                        <ActionButton
                            variant="secondary"
                            className="w-full flex-none"
                            loading={switching}
                            onClick={() => void handleSwitch()}
                        >
                            <Trans>Switch to that account</Trans>
                        </ActionButton>
                    ) : null}
                </div>
            </div>
        </Modal>
    );
}

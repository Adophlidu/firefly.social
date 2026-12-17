import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { Navigate, useLocation, useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { NavigationBar } from '#/components/NavigationBar.js';
import { RoutePath, useSendStepSearch, useSendToken } from '#/components/SendTransactionModal/types.js';
import { TransactionStatusUncertainError } from '#/constants/error.js';
import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';

export function FailedView() {
    const [reported, setReported] = useState(false);

    const navigate = useNavigate();
    const { token } = useSendToken();
    const sendSearch = useSendStepSearch();
    const location = useLocation();
    const state = location.state as unknown as { error: Error };

    // Capture error on mount so it survives route transition re-renders.
    const errorRef = useRef(state?.error);

    const [{ loading }, handleReport] = useAsyncFn(async () => {
        if (!errorRef.current) return;

        captureException(ExceptionId.CUSTOM_ERROR, errorRef.current, {
            handler: 'SendTransactionModal - FailedView',
        });
        setReported(true);

        enqueueSuccessMessage(<Trans>Issue reported.</Trans>);
    }, []);

    if (!errorRef.current) {
        return <Navigate to={token ? RoutePath.Amount : RoutePath.SelectToken} search={sendSearch} />;
    }

    const error = errorRef.current;
    const isStatusUncertain = TransactionStatusUncertainError.is(error);

    return (
        <div className="flex w-full flex-1 flex-col overflow-y-auto pb-4">
            <NavigationBar
                onBack={() =>
                    isStatusUncertain
                        ? navigate({ to: '/' })
                        : navigate({ to: RoutePath.Amount, search: sendSearch, replace: true })
                }
            >
                {isStatusUncertain ? <Trans>Transaction unconfirmed</Trans> : <Trans>Transaction failed</Trans>}
            </NavigationBar>
            <div className="my-auto flex size-full flex-col justify-between px-4">
                <div className="flex flex-col items-center gap-4 pb-6">
                    {isStatusUncertain ? (
                        <AlertCircleIcon variant="filled" width={64} height={64} className="text-warn" />
                    ) : (
                        <CloseCircleIcon variant="filled" color="#ff3545" width={64} height={64} />
                    )}
                    <p className="text-2xl font-semibold text-main">
                        {isStatusUncertain ? <Trans>Transaction unconfirmed</Trans> : <Trans>Transaction failed</Trans>}
                    </p>
                    {isStatusUncertain ? (
                        <>
                            <p className="text-center text-sm text-second">
                                <Trans>
                                    Your transfer may have already been sent. Check your activities before trying again.
                                </Trans>
                            </p>
                            {error.message ? (
                                <pre className="max-h-[200px] w-full overflow-y-auto overflow-x-hidden whitespace-pre-wrap break-words text-center text-sm text-second">
                                    {error.message}
                                </pre>
                            ) : null}
                        </>
                    ) : (
                        <pre className="max-h-[200px] w-full overflow-y-auto overflow-x-hidden text-center text-sm text-second">
                            {error.message}
                        </pre>
                    )}
                </div>
                <div className="flex w-full items-center gap-2">
                    <ActionButton
                        variant="secondary"
                        className="h-10 w-full rounded-lg border-none bg-secondaryLine text-medium"
                        onClick={() => handleReport()}
                        disabled={reported}
                        loading={loading}
                    >
                        <Trans>Report issue</Trans>
                    </ActionButton>
                    {isStatusUncertain ? (
                        <ActionButton
                            className="h-10 w-full rounded-lg"
                            onClick={() =>
                                navigate({
                                    to: '/tokens/activities',
                                    search: token ? { network: token.networkType } : undefined,
                                    replace: true,
                                })
                            }
                        >
                            <span className="text-medium">
                                <Trans>View activities</Trans>
                            </span>
                        </ActionButton>
                    ) : (
                        <ActionButton
                            className="h-10 w-full rounded-lg"
                            onClick={() => navigate({ to: RoutePath.Amount, search: sendSearch, replace: true })}
                        >
                            <span className="text-medium">
                                <Trans>Try again</Trans>
                            </span>
                        </ActionButton>
                    )}
                </div>
            </div>
        </div>
    );
}

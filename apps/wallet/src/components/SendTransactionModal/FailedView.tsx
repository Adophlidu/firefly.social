import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { Navigate, useLocation, useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { NavigationBar } from '#/components/NavigationBar.js';
import { RoutePath, useSendStepSearch, useSendToken } from '#/components/SendTransactionModal/types.js';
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

    return (
        <div className="flex w-full flex-1 flex-col overflow-y-auto pb-4">
            <NavigationBar onBack={() => navigate({ to: RoutePath.Amount, search: sendSearch, replace: true })}>
                <Trans>Transaction failed</Trans>
            </NavigationBar>
            <div className="my-auto flex size-full flex-col justify-between px-4">
                <div className="flex flex-col items-center gap-4 pb-6">
                    <CloseCircleIcon variant="filled" color="#ff3545" width={64} height={64} />
                    <p className="text-2xl font-semibold text-main">
                        <Trans>Transaction failed</Trans>
                    </p>
                    <pre className="max-h-[200px] w-full overflow-y-auto overflow-x-hidden text-center text-sm text-second">
                        {errorRef.current.message}
                    </pre>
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
                    <ActionButton
                        className="h-10 w-full rounded-lg"
                        onClick={() => navigate({ to: RoutePath.Amount, search: sendSearch, replace: true })}
                    >
                        <span className="text-medium">
                            <Trans>Try again</Trans>
                        </span>
                    </ActionButton>
                </div>
            </div>
        </div>
    );
}

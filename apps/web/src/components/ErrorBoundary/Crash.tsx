'use client';

import PageErrorIcon from '@dimensiondev/assets/radar.svg';
import { IS_PRODUCTION } from '@dimensiondev/constants';
import { envs } from '@dimensiondev/envs/web';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { LinguiContext } from '@lingui/react';
import { useContext } from 'react';

import { ErrorHandler } from '#/components/ErrorHandler.js';
import { useCopyText } from '#/hooks/useCopyText.js';
import { useDeveloperSettingsState } from '#/store/useDeveloperSettingsStore.js';

interface ErrorBoundaryError {
    /** Type of the Error */
    type: string;
    /** The Error message */
    message: string;
    /** The error stack */
    stack: string;
}

export interface CrashProps extends React.PropsWithChildren<ErrorBoundaryError> {
    /** Type of the Error */
    type: string;
    /** The Error message */
    message: string;
    /** The error stack */
    stack: string;
    onRetry: () => void;
}

// ErrorHandler only reads the error to pick a FetchError/AuthenticationError message; the
// boundary hands us a normalized copy, so the generic message is what users see.
const crashError = new Error('Something went wrong.');

function CrashDetails(error: ErrorBoundaryError) {
    const developmentAPI = useDeveloperSettingsState.use.developmentAPI();
    const reportBody = `I was *doing something...*, then application reports an error.

> ${error.message}

Error stack:

<pre>${error.stack}</pre>

Version: ${envs.shared.VERSION}
Commit Hash: ${envs.shared.COMMIT_HASH}
Developer Settings: ${developmentAPI}
`;

    const [copied, handleCopy] = useCopyText(reportBody, { enqueueSuccessMessage: false });

    return (
        <div className="mx-4 mb-6 overflow-x-auto rounded-md border border-red-500 p-2 text-red-500 contain-paint">
            <div className="mb-2 select-text">
                {error.type}: {error.message}
            </div>
            <div className="mb-2 text-sm text-green-600">The error has been reported automatically.</div>
            <button
                className="rounded-md border border-blue-500 px-2 py-1 text-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={copied ? undefined : () => handleCopy()}
            >
                {copied ? 'Copied' : 'Copy'}
            </button>
            <div className="mt-2 select-text overflow-x-auto text-xs">
                <pre>
                    <code>{error.stack}</code>
                </pre>
            </div>
        </div>
    );
}

export function CrashUI({ onRetry, ...error }: CrashProps) {
    // The boundary in the root layout sits above the i18n providers, where <Trans> can't render.
    const hasI18n = useContext(LinguiContext) !== null;

    return (
        <div className="flex w-full flex-1 flex-col">
            {hasI18n ? (
                <ErrorHandler error={crashError} reset={onRetry} className="h-auto min-h-80" />
            ) : (
                <NoResultsFallback
                    illustration={PageErrorIcon}
                    message="Failed to load"
                    action={
                        <ActionButton className="w-auto flex-none whitespace-nowrap" onClick={onRetry}>
                            Retry
                        </ActionButton>
                    }
                    className="min-h-80"
                />
            )}
            {/* Raw message and stack help on dev, Preview and staging; production users never see them. */}
            {IS_PRODUCTION ? null : <CrashDetails {...error} />}
        </div>
    );
}

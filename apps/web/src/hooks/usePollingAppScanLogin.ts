import { AsyncStatus, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useCallbackRef } from '@dimensiondev/hooks/useCallbackRef';
import { fingerprintToken } from '@dimensiondev/utils/fingerprintToken';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { t } from '@lingui/core/macro';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { enqueueErrorMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { getErrorMessageFromError } from '#/helpers/getSnackbarMessageFromError.js';
import { getDesktopStatus } from '#/providers/firefly/endpoint/getDesktopStatus.js';
import { captureSignInWithFireflyAppSuccessEvent } from '#/providers/telemetry/captureSyncTokenEvent.js';
import { DesktopLinkInfoStatus, type DesktopLinkInfoStatusData } from '#/providers/types/Firefly.js';
import { loginWithAppScan } from '#/services/loginWithAppScan.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

export function usePollingAppScanLogin(
    otp?: string,
    session?: string,
    options?: {
        enabled?: boolean;
        onSuccess?: () => void;
        onFailure?: (error: unknown) => void;
        onCancel?: () => void;
        onExpired?: () => void;
    },
) {
    const enabled = options?.enabled ?? true;
    const onSuccessRef = useCallbackRef(options?.onSuccess);
    const onFailureRef = useCallbackRef(options?.onFailure);
    const onCancelRef = useCallbackRef(options?.onCancel);
    const onExpiredRef = useCallbackRef(options?.onExpired);

    const { setAsyncStatus } = useGlobalState();

    const { data } = useQuery({
        // The session alone polls the login result, so only its fingerprint goes in the key.
        queryKey: ['desktop-session-status', fingerprintToken(session)],
        queryFn() {
            if (!session) return;
            return getDesktopStatus(session);
        },
        refetchInterval(query) {
            if (query.state.data?.status === DesktopLinkInfoStatus.Expired) return false;
            return 1000 * 5;
        },
        // the interval pauses while the tab is hidden; check right away when the visitor
        // comes back from the app instead of waiting for the next tick
        refetchOnWindowFocus: true,
        enabled: enabled && !!session,
    });

    const [{ loading }, login] = useAsyncFn(
        async (data: DesktopLinkInfoStatusData, otp: string) => {
            if (data?.status !== DesktopLinkInfoStatus.Confirm || !otp || !data?.encryptedData) return;

            try {
                setAsyncStatus(Source.Firefly, AsyncStatus.Pending);

                const isSigned = await loginWithAppScan(data, otp);
                if (isSigned) {
                    captureSignInWithFireflyAppSuccessEvent();
                    onSuccessRef.current?.();
                } else onCancelRef.current?.();
            } catch (error) {
                // The toast only shows a generic message for most of these errors; keep the
                // real one (superseded transition, unauthorized session, ...) in the tracker.
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'usePollingAppScanLogin',
                    op: 'loginWithAppScan',
                });
                enqueueErrorMessage(getErrorMessageFromError(error, t`Failed to login.`));
                onFailureRef.current?.(error);
                throw error;
            } finally {
                setAsyncStatus(Source.Firefly, AsyncStatus.Idle);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [],
    );

    // tracks the last (session, status) pair we've already reacted to, so a status that keeps
    // polling the same value (e.g. Confirm, Cancel) doesn't re-fire login/callbacks every tick
    const handledRef = useRef<{ session?: string; status: DesktopLinkInfoStatus | null }>({
        session: undefined,
        status: null,
    });

    useEffect(() => {
        if (!enabled || !data) return;
        const status = data.status;

        if (handledRef.current.session === session && handledRef.current.status === status) return;

        switch (status) {
            case DesktopLinkInfoStatus.Confirm:
                if (data?.encryptedData && otp) {
                    handledRef.current = { session, status };
                    login(data, otp);
                }
                return;
            case DesktopLinkInfoStatus.Cancel:
                handledRef.current = { session, status };
                enqueueWarningMessage(t`Mobile QR login is interrupted. Please try again.`);
                onCancelRef.current?.();
                return;
            case DesktopLinkInfoStatus.Expired:
                handledRef.current = { session, status };
                enqueueWarningMessage(t`This QR code is no longer valid. Please scan a new one to continue.`);
                onExpiredRef.current?.();
                return;
            case DesktopLinkInfoStatus.Pending:
                break;
            default:
                safeUnreachable(status);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, login, otp, data, session]);

    return { loading };
}

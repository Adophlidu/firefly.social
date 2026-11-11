import { Trans } from '@lingui/react/macro';
import { UnsupportedProviderMethodError, UserRejectedRequestError } from 'viem';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { type MiniAppIdentity, resolveMiniAppRpcPolicy, summarizeMiniAppRequest } from '#/helpers/miniAppRpc.js';
import { MiniAppRequestSummaryContent } from '#/modals/FrameViewerModal/MiniAppRequestSummary.js';
import type { RequestArguments } from '#/types/ethereum.js';

type RequestHandler = (requestArguments: RequestArguments) => Promise<unknown>;

/**
 * Asks the user, in a Firefly dialog that names the mini app or frame, whether
 * to pass a signing or spending request on to the wallet. Throws EIP-1193 4001
 * when the dialog is dismissed.
 */
export async function confirmMiniAppRequest(miniApp: MiniAppIdentity, method: string, params: unknown) {
    const confirmed = await openAndWaitForCloseConfirmModal({
        title: <Trans>Wallet request</Trans>,
        variant: 'normal',
        enableCancelButton: true,
        confirmButtonText: <Trans>Continue</Trans>,
        content: (
            <MiniAppRequestSummaryContent
                miniApp={miniApp}
                method={method}
                summary={summarizeMiniAppRequest(method, params)}
            />
        ),
    });
    if (!confirmed) {
        throw new UserRejectedRequestError(new Error(`${miniApp.host}: ${method} rejected by the user`));
    }
}

/**
 * Gates the EIP-1193 provider handed to a mini app: unknown methods are answered
 * with EIP-1193 4200, and anything that signs or spends is forwarded only after
 * the user confirmed it in a Firefly dialog that names the mini app (the wallet
 * UI alone cannot tell a mini app from a first-party request). A dismissed
 * dialog answers with EIP-1193 4001.
 */
export function guardMiniAppRequest(request: RequestHandler, miniApp: MiniAppIdentity): RequestHandler {
    return async (requestArguments) => {
        const { method, params } = requestArguments;

        switch (resolveMiniAppRpcPolicy(method)) {
            case 'allow':
                return request(requestArguments);
            case 'confirm':
                await confirmMiniAppRequest(miniApp, method, params);
                return request(requestArguments);
            default:
                throw new UnsupportedProviderMethodError(new Error(`${method} is not available to mini apps`), {
                    method,
                });
        }
    };
}

import { UserRejectedRequestError } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ confirm: vi.fn() }));

vi.mock('#/controllers/openConfirmModal.js', () => ({ openAndWaitForCloseConfirmModal: mocks.confirm }));
vi.mock('#/modals/FrameViewerModal/MiniAppRequestSummary.js', () => ({ MiniAppRequestSummaryContent: () => null }));

const { confirmMiniAppRequest, guardMiniAppRequest } = await import('#/modals/FrameViewerModal/guardMiniAppRequest.js');

const FRAME = { name: 'Mint now', origin: 'https://frames.example', host: 'frames.example' };
const TX = [{ to: '0x1111111111111111111111111111111111111111', value: '0x1' }];

describe('confirmMiniAppRequest', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('resolves once the user continues', async () => {
        mocks.confirm.mockResolvedValue(true);
        await expect(confirmMiniAppRequest(FRAME, 'eth_sendTransaction', TX)).resolves.toBeUndefined();
        expect(mocks.confirm).toHaveBeenCalledOnce();
    });

    it('throws EIP-1193 4001 naming the host when the dialog is dismissed', async () => {
        mocks.confirm.mockResolvedValue(false);
        const error = await confirmMiniAppRequest(FRAME, 'eth_sendTransaction', TX).catch((e: unknown) => e);
        expect(error).toBeInstanceOf(UserRejectedRequestError);
        expect(String(error)).toContain('frames.example');
    });
});

describe('guardMiniAppRequest', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('never forwards a confirmed method the user dismissed', async () => {
        mocks.confirm.mockResolvedValue(false);
        const request = vi.fn();
        await expect(
            guardMiniAppRequest(request, FRAME)({ method: 'eth_sendTransaction', params: TX }),
        ).rejects.toBeInstanceOf(UserRejectedRequestError);
        expect(request).not.toHaveBeenCalled();
    });
});

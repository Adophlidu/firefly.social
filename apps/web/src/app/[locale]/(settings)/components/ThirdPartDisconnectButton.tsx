import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { UnlinkIcon } from '@dimensiondev/icons/UnlinkIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';

import { openAndWaitForCloseDisconnectFireflyAccountModal } from '#/controllers/openDisconnectFireflyAccountModal.js';
import type { Account } from '#/providers/types/Account.js';

interface Props {
    account: Account;
    onSucceed?: () => void;
}

export function ThirdPartDisconnectButton({ account, onSucceed }: Props) {
    const [{ loading }, handleDisconnect] = useAsyncFn(async () => {
        await openAndWaitForCloseDisconnectFireflyAccountModal({
            account,
        });
        onSucceed?.();
    }, [account, onSucceed]);

    return (
        <IconButton
            icon={UnlinkIcon}
            label={t`Disconnect`}
            loading={loading}
            className="text-lightMain"
            onClick={handleDisconnect}
        />
    );
}

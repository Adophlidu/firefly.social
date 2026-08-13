import DisconnectIcon from '@dimensiondev/assets/disconnect.svg';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';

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

    if (loading) {
        return <LoadingIcon className="text-lightMain" />;
    }

    return (
        <ClickableButton className="text-lightMain" disabled={loading} onClick={handleDisconnect}>
            <DisconnectIcon width={24} height={24} />
        </ClickableButton>
    );
}

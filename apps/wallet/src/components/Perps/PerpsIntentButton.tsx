import { encodePerpsIntent, type PerpsIntent } from '@dimensiondev/iframe-bridge';
import { useNavigate } from '@tanstack/react-router';

import { capturePerpsActionClickAndWait, isPerpsActionIntent } from '#/helpers/perpsTelemetry.js';
import { useCachedEvmAddress } from '#/hooks/useCachedWalletAddresses.js';

export function PerpsIntentButton({
    intent,
    children,
    className,
}: {
    intent: PerpsIntent;
    children: React.ReactNode;
    className?: string;
}) {
    const navigate = useNavigate();
    const address = useCachedEvmAddress();
    const handleClick = async () => {
        try {
            if (address && isPerpsActionIntent(intent)) await capturePerpsActionClickAndWait(intent, address);
        } finally {
            await navigate({ to: `/perps/?${encodePerpsIntent(intent)}` });
        }
    };

    return (
        <button type="button" className={className} onClick={() => void handleClick()}>
            {children}
        </button>
    );
}

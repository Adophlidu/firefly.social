import { TokenIcon } from '#/components/PhonePreview/ui/TokenIcon.js';

/**
 * Token icon. Thin wrapper over TokenIcon (kept for the existing call sites):
 * real logo from `iconUrl`, then a brand mark, then a colored ticker disc.
 */
export function TokenChip({
    symbol,
    color,
    size = 30,
    iconUrl,
}: {
    symbol: string;
    color: string;
    size?: number;
    iconUrl?: string;
}) {
    return <TokenIcon symbol={symbol} color={color} size={size} iconUrl={iconUrl} />;
}

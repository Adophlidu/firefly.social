import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';

import { getCSSPropertiesFromThemeSettings } from '#/helpers/getCSSPropertiesFromThemeSettings.js';
import type { ThemeGroupSettings } from '#/providers/types/FireflyRedPacket.js';
import { UsageType } from '#/types/rp.js';

interface AuthorTextProps {
    theme: ThemeGroupSettings;
    usage: UsageType;
    from?: string;
    ContainerStyle?: React.CSSProperties;
}

export function AuthorText({ theme, usage, from = 'unknown', ...props }: AuthorTextProps) {
    switch (usage) {
        case UsageType.Cover:
            return (
                <div
                    style={{
                        ...getCSSPropertiesFromThemeSettings(theme.normal.title3),
                        ...props.ContainerStyle,
                        fontWeight: 400,
                    }}
                >
                    {`From ${formatAddressEthereum(from, 4)}`}
                </div>
            );
        case UsageType.Payload:
            return (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        position: 'absolute',
                        top: 440,
                        fontWeight: 400,
                        ...props.ContainerStyle,
                    }}
                >
                    <div style={getCSSPropertiesFromThemeSettings(theme.cover.title1)}>From</div>
                    <div style={getCSSPropertiesFromThemeSettings(theme.cover.title2)}>
                        {formatAddressEthereum(from, 4)}
                    </div>
                </div>
            );
        default:
            safeUnreachable(usage);
            return null;
    }
}

import FarcasterIcon from '@dimensiondev/assets/farcaster-fill.svg';
import LensIcon from '@dimensiondev/assets/lens-fill.svg';
import XIcon from '@dimensiondev/assets/x-fill.svg';
import { RelatedWalletSource } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { memo, type SVGProps } from 'react';

export interface RelatedSourceIconProps extends SVGProps<SVGSVGElement> {
    size?: number;
    source: RelatedWalletSource;
}

export const RelatedSourceIcon = memo(function RelatedSourceIcon({
    source,
    size = 20,
    style,
    ...props
}: RelatedSourceIconProps) {
    const sizeStyle = { width: size, height: size, ...style };

    switch (source) {
        case RelatedWalletSource.lens:
            return <LensIcon {...props} style={sizeStyle} width={size} height={size} />;
        case RelatedWalletSource.farcaster:
            return <FarcasterIcon {...props} style={sizeStyle} width={size} height={size} />;
        case RelatedWalletSource.twitter:
            return <XIcon {...props} style={sizeStyle} width={size} height={size} />;
        case RelatedWalletSource.cyber:
        case RelatedWalletSource.ethLeaderboard:
        case RelatedWalletSource.firefly:
        case RelatedWalletSource.hand_writing:
        case RelatedWalletSource.other:
        case RelatedWalletSource.pfp:
        case RelatedWalletSource.rss3:
        case RelatedWalletSource.twitter_hexagon:
        case RelatedWalletSource.uniswap:
        case RelatedWalletSource.particle:
            return null;
        default:
            safeUnreachable(source);
            return null;
    }
});

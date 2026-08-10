import BskyIcon from '@dimensiondev/assets/bsky-circle.svg';
import BskyFillIcon from '@dimensiondev/assets/bsky-fill.svg';
import BskySquareIcon from '@dimensiondev/assets/bsky-square.svg';
import FarcasterIcon from '@dimensiondev/assets/farcaster.svg';
import FarcasterFillIcon from '@dimensiondev/assets/farcaster-fill.svg';
import FarcasterSquareIcon from '@dimensiondev/assets/farcaster-square.svg';
import LensIcon from '@dimensiondev/assets/lens.svg';
import ColorfulLensIcon from '@dimensiondev/assets/lens-circle-small.svg';
import LensFillIcon from '@dimensiondev/assets/lens-fill.svg';
import LensSquareIcon from '@dimensiondev/assets/lens-square.svg';
import XFillIcon from '@dimensiondev/assets/x-fill.svg';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { XIcon } from '@dimensiondev/ui/XIcon';
import { type CSSProperties, memo, type SVGAttributes } from 'react';

export interface SocialSourceIconProps extends SVGAttributes<SVGElement> {
    size?: number;
    source: SocialSource;
    /** If true, use the colorful Lens icon. */
    colorful?: boolean;
    /** Monochrome */
    mono?: boolean;
    square?: boolean;
    isDark?: boolean;
}

const ColorIconMap = {
    [Source.Lens]: LensIcon,
    [Source.Farcaster]: FarcasterIcon,
    [Source.Twitter]: XIcon,
    [Source.Bsky]: BskyIcon,
} as const;
const MonochromeIconMap = {
    [Source.Lens]: LensFillIcon,
    [Source.Farcaster]: FarcasterFillIcon,
    [Source.Twitter]: XFillIcon,
    [Source.Bsky]: BskyFillIcon,
} as const;

const SquareIconMap = {
    [Source.Lens]: LensSquareIcon,
    [Source.Farcaster]: FarcasterSquareIcon,
    [Source.Twitter]: XIcon,
    [Source.Bsky]: BskySquareIcon,
} as const;

const ColorfulIconMap = {
    [Source.Lens]: (props: SVGAttributes<SVGElement>) => <ColorfulLensIcon className="text-[#00B641]" {...props} />,
    [Source.Farcaster]: FarcasterIcon,
    [Source.Twitter]: XIcon,
    [Source.Bsky]: BskyIcon,
} as const;
const ColorfulMonoIconMap = {
    [Source.Lens]: (props: SVGAttributes<SVGElement>) => (
        <ColorfulLensIcon className="text-transparent [--lens-face-color:white]" {...props} />
    ),
    [Source.Farcaster]: FarcasterFillIcon,
    [Source.Twitter]: XFillIcon,
    [Source.Bsky]: BskyFillIcon,
};

export const SocialSourceIcon = memo(function SocialSourceIcon({
    source,
    size = 20,
    mono,
    square,
    isDark,
    colorful,
    style,
    ...props
}: SocialSourceIconProps) {
    const sizeStyle: CSSProperties = { width: size, height: size, ...style };
    const map = square
        ? SquareIconMap
        : mono
          ? colorful
              ? ColorfulMonoIconMap
              : MonochromeIconMap
          : colorful
            ? ColorfulIconMap
            : ColorIconMap;
    const Icon = map[source];

    if (!Icon) return null;
    const isXIcon = Icon === XIcon;
    if (isXIcon) {
        return <Icon {...props} style={sizeStyle} width={size} height={size} isDark={isDark} square={square} />;
    }
    return <Icon {...props} style={sizeStyle} width={size} height={size} />;
});

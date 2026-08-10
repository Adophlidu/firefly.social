import XIconDark from '@dimensiondev/assets/x-circle-dark.svg';
import XIconLight from '@dimensiondev/assets/x-circle-light.svg';
import XSquareDarkIcon from '@dimensiondev/assets/x-square-dark.svg';
import XSquareLightIcon from '@dimensiondev/assets/x-square-light.svg';
import type { SVGProps } from 'react';

export interface XIconProps extends SVGProps<SVGSVGElement> {
    square?: boolean;
    isDark?: boolean;
}

export function XIcon({ isDark = false, square, ...svgProps }: XIconProps) {
    const Icon = square ? (isDark ? XSquareDarkIcon : XSquareLightIcon) : isDark ? XIconDark : XIconLight;
    return <Icon {...svgProps} />;
}

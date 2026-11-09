import FireflyMonochromeSvg from '@dimensiondev/assets/firefly-monochrome.svg';
import { memo, type SVGProps } from 'react';

/** The Firefly mark in `currentColor`. */
export const FireflyMonochromeLogo = memo(function FireflyMonochromeLogo(props: SVGProps<SVGSVGElement>) {
    return <FireflyMonochromeSvg {...props} />;
});

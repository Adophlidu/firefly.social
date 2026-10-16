import type { IconProps } from '@dimensiondev/icons/createIcon';
import { LoaderIcon } from '@dimensiondev/icons/LoaderIcon';

interface LoadingBaseProps extends IconProps {
    size?: number;
}

export function LoadingBase({ size, ...props }: LoadingBaseProps) {
    return <LoaderIcon width={size} height={size} {...props} className="animate-spin" />;
}

import FallbackAvatarSVG from '@dimensiondev/assets/firefly-avatar-fallback.svg';
import { FIREFLY_STAMP_URL } from '@dimensiondev/constants/static';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

export function EditProfileAvatar({ pfp, name, size = 108 }: { pfp: string; name: string; size?: number }) {
    const { control } = useFormContext();
    const value = useWatch({ control, name }) as File;
    const data = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
    if (pfp?.startsWith(FIREFLY_STAMP_URL)) {
        return <FallbackAvatarSVG width={size} height={size} className="rounded-full border border-secondaryLine" />;
    }
    return <Avatar src={data || pfp} size={size} alt="avatar" />;
}

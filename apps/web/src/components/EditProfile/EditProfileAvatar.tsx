import { FIREFLY_STAMP_URL } from '@dimensiondev/constants/static';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { useLingui } from '@lingui/react/macro';
import { useFormContext, useWatch } from 'react-hook-form';

import { useObjectUrl } from '#/hooks/useObjectUrl.js';

export function EditProfileAvatar({ pfp, name, size = 108 }: { pfp: string; name: string; size?: number }) {
    const { t } = useLingui();
    const { control } = useFormContext();
    const value = useWatch({ control, name }) as File;
    const data = useObjectUrl(value);
    const src = data || (pfp?.startsWith(FIREFLY_STAMP_URL) ? '' : pfp);
    return <Avatar src={src} size={size} alt={t`Profile picture`} className="border border-secondaryLine" />;
}

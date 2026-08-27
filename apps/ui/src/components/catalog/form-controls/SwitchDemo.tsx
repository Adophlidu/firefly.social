'use client';

import { Switch } from '@dimensiondev/ui/Switch';
import { memo, useState } from 'react';

export const SwitchDemo = memo(function SwitchDemo({ size, loading }: { size: 'small' | 'medium'; loading?: boolean }) {
    const [checked, setChecked] = useState(size === 'medium');
    return <Switch size={size} checked={checked} onChange={setChecked} loading={loading} />;
});

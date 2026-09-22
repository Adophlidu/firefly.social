'use client';

import { Switch, type SwitchProps } from '@dimensiondev/ui/Switch';
import { memo, useState } from 'react';

type SwitchDemoProps = Pick<SwitchProps, 'size' | 'loading' | 'tone' | 'className' | 'thumbClassName'>;

export const SwitchDemo = memo(function SwitchDemo({ size = 'medium', ...rest }: SwitchDemoProps) {
    const [checked, setChecked] = useState(size !== 'small');
    return <Switch size={size} checked={checked} onChange={setChecked} {...rest} />;
});

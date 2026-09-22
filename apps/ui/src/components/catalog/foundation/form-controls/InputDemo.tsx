'use client';

import { Input, type InputProps } from '@dimensiondev/ui/Input';
import { memo, useState } from 'react';

type InputDemoProps = Pick<InputProps, 'className' | 'placeholder' | 'disabled'>;

export const InputDemo = memo(function InputDemo(props: InputDemoProps) {
    const [value, setValue] = useState('');
    return <Input {...props} value={value} onChange={(event) => setValue(event.target.value)} />;
});

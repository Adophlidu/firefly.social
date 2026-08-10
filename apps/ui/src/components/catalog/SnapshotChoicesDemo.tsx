'use client';

import { SnapshotApprovalChoices } from '@dimensiondev/ui/SnapshotApprovalChoices';
import { SnapshotQuadraticChoices } from '@dimensiondev/ui/SnapshotQuadraticChoices';
import { SnapshotRankChoices } from '@dimensiondev/ui/SnapshotRankChoices';
import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';
import { memo, useState } from 'react';

const CHOICES = ['Yes', 'No', 'Abstain'];

export const SnapshotSingleChoicesDemo = memo(function SnapshotSingleChoicesDemo() {
    const [value, setValue] = useState<number | undefined>(1);
    return <SnapshotSingleChoices choices={CHOICES} value={value} onChange={setValue} />;
});

export const SnapshotApprovalChoicesDemo = memo(function SnapshotApprovalChoicesDemo() {
    const [value, setValue] = useState<number[]>([1]);
    return <SnapshotApprovalChoices choices={CHOICES} value={value} onChange={setValue} />;
});

export const SnapshotQuadraticChoicesDemo = memo(function SnapshotQuadraticChoicesDemo() {
    const [value, setValue] = useState<{ [key: string]: number }>({ 1: 2 });
    return <SnapshotQuadraticChoices choices={CHOICES} value={value} onChange={setValue} />;
});

export const SnapshotRankChoicesDemo = memo(function SnapshotRankChoicesDemo() {
    const [value, setValue] = useState<number[]>([1, 2, 3]);
    return <SnapshotRankChoices choices={CHOICES} value={value} onChange={setValue} />;
});

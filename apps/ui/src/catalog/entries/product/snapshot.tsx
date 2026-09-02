import { SnapshotState } from '@dimensiondev/enums';
import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';

import type { CatalogCategory } from '#/catalog/types.js';
import {
    SnapshotApprovalChoicesDemo,
    SnapshotQuadraticChoicesDemo,
    SnapshotRankChoicesDemo,
    SnapshotSingleChoicesDemo,
} from '#/components/catalog/product/snapshot/SnapshotChoicesDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const snapshotCategory: CatalogCategory = {
    slug: 'snapshot',
    section: 'product',
    label: 'Snapshot',
    description: 'Snapshot governance widgets — proposal voting-choice pickers and status pills.',
    entries: [
        {
            slug: 'snapshot-choices',
            title: 'Snapshot Choices',
            description:
                "Live @dimensiondev/ui/Snapshot{Single,Approval,Quadratic,Rank}Choices — voting-choice pickers for Snapshot proposals, always rendered on a white card regardless of theme (matches Snapshot's own branding). Click / drag to interact.",
            examples: [
                {
                    label: 'Single',
                    render: <SnapshotSingleChoicesDemo />,
                    usage: `import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';

<SnapshotSingleChoices choices={choices} value={value} onChange={setValue} />`,
                },
                {
                    label: 'Approval',
                    description: 'Multi-select.',
                    render: <SnapshotApprovalChoicesDemo />,
                    usage: `import { SnapshotApprovalChoices } from '@dimensiondev/ui/SnapshotApprovalChoices';

<SnapshotApprovalChoices choices={choices} value={values} onChange={setValues} />`,
                },
                {
                    label: 'Quadratic',
                    render: <SnapshotQuadraticChoicesDemo />,
                    usage: `import { SnapshotQuadraticChoices } from '@dimensiondev/ui/SnapshotQuadraticChoices';

<SnapshotQuadraticChoices choices={choices} value={quantities} onChange={setQuantities} />`,
                },
                {
                    label: 'Ranked',
                    description: 'Drag to reorder — uses framer-motion.',
                    render: <SnapshotRankChoicesDemo />,
                    usage: `import { SnapshotRankChoices } from '@dimensiondev/ui/SnapshotRankChoices';

<SnapshotRankChoices choices={choices} value={order} onChange={setOrder} />`,
                },
            ],
        },
        {
            slug: 'snapshot-status',
            title: 'Snapshot Status',
            description:
                'Live @dimensiondev/ui/SnapshotStatus — status pill for Snapshot proposals, styled per SnapshotState enum value, with the title built in via <Trans>.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="active">
                                <SnapshotStatus status={SnapshotState.Active} />
                            </Swatch>
                            <Swatch label="pending">
                                <SnapshotStatus status={SnapshotState.Pending} />
                            </Swatch>
                            <Swatch label="passed">
                                <SnapshotStatus status={SnapshotState.Passed} />
                            </Swatch>
                            <Swatch label="rejected">
                                <SnapshotStatus status={SnapshotState.Rejected} />
                            </Swatch>
                            <Swatch label="closed">
                                <SnapshotStatus status={SnapshotState.Closed} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { SnapshotStatus } from '@dimensiondev/ui/SnapshotStatus';

<SnapshotStatus status={SnapshotState.Active} />`,
                },
            ],
        },
    ],
};

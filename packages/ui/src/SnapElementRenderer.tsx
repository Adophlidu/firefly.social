'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import type { SnapAction, SnapUI } from '@dimensiondev/workers-snap';
import type { ReactNode } from 'react';

import { SnapBadge } from '#/SnapBadge.js';
import { SnapBarChart } from '#/SnapBarChart.js';
import { SnapButton } from '#/SnapButton.js';
import { SnapCellGrid } from '#/SnapCellGrid.js';
import { useSnapContext } from '#/SnapContext.js';
import { SnapIcon } from '#/SnapIcon.js';
import { SnapImage } from '#/SnapImage.js';
import { SnapInput } from '#/SnapInput.js';
import { SnapItem } from '#/SnapItem.js';
import { SnapItemGroup } from '#/SnapItemGroup.js';
import { SnapProgress } from '#/SnapProgress.js';
import { SnapSeparator } from '#/SnapSeparator.js';
import { SnapSlider } from '#/SnapSlider.js';
import { SnapSwitch } from '#/SnapSwitch.js';
import { SnapText } from '#/SnapText.js';
import { SnapToggleGroup } from '#/SnapToggleGroup.js';

const GAP_MAP = {
    none: 'gap-0',
    sm: 'gap-1',
    md: 'gap-3',
    lg: 'gap-5',
};

const JUSTIFY_MAP = {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
    between: 'justify-between',
    around: 'justify-around',
};

interface Props {
    elementId: string;
    ui: SnapUI;
    onAction: (action: SnapAction, elementId: string) => void;
}

export function SnapElementRenderer({ elementId, ui, onAction }: Props) {
    const { accent, loading } = useSnapContext();
    const element = ui.elements[elementId];
    if (!element) return null;

    const renderChildren = (): ReactNode => {
        if (!element.children?.length) return null;
        return element.children.map((childId) => (
            <SnapElementRenderer key={childId} elementId={childId} ui={ui} onAction={onAction} />
        ));
    };

    switch (element.type) {
        case 'text':
            return <SnapText props={element.props} />;

        case 'button':
            return (
                <SnapButton
                    props={element.props}
                    accent={accent}
                    elementId={elementId}
                    action={element.on?.press}
                    onPress={onAction}
                    disabled={loading}
                />
            );

        case 'image':
            return <SnapImage props={element.props} />;

        case 'badge':
            return <SnapBadge props={element.props} accent={accent} />;

        case 'icon':
            return <SnapIcon props={element.props} />;

        case 'separator':
            return <SnapSeparator props={element.props} />;

        case 'progress':
            return <SnapProgress props={element.props} accent={accent} />;

        case 'item':
            return (
                <SnapItem
                    props={element.props}
                    onPress={element.on?.press ? () => onAction(element.on!.press!, elementId) : undefined}
                >
                    {renderChildren()}
                </SnapItem>
            );

        case 'item_group':
            return <SnapItemGroup props={element.props}>{renderChildren()}</SnapItemGroup>;

        case 'bar_chart':
            return <SnapBarChart props={element.props} accent={accent} />;

        case 'cell_grid':
            return <SnapCellGrid name={elementId} props={element.props} accent={accent} />;

        case 'input':
            return <SnapInput props={element.props} />;

        case 'slider':
            return <SnapSlider props={element.props} accent={accent} />;

        case 'switch':
            return <SnapSwitch props={element.props} accent={accent} />;

        case 'toggle_group':
            return <SnapToggleGroup props={element.props} accent={accent} />;

        case 'stack': {
            const { direction = 'vertical', gap = 'md', justify } = element.props;
            return (
                <div
                    className={classNames('flex w-full', GAP_MAP[gap], justify ? JUSTIFY_MAP[justify] : '', {
                        'flex-col': direction === 'vertical',
                        'flex-row flex-wrap items-center': direction === 'horizontal',
                    })}
                >
                    {renderChildren()}
                </div>
            );
        }

        default:
            return null;
    }
}

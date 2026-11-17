'use client';

import { type RefObject, useEffect, useState } from 'react';

/** A block feeding one or more blocks in the next column, by their `data-node` ids. */
export interface ConnectorEdge {
    from: string;
    to: string[];
}

interface BracketConnectorsProps {
    containerRef: RefObject<HTMLDivElement | null>;
    edges: ConnectorEdge[];
    color: string;
    strokeWidth?: number;
}

function findNode(container: HTMLElement, id: string) {
    return container.querySelector<HTMLElement>(`[data-node="${id}"]`);
}

/**
 * Elbow lines from each block's right edge to the blocks it feeds, measured from
 * the rendered DOM so they follow the layout at any width.
 */
export function BracketConnectors({ containerRef, edges, color, strokeWidth = 1 }: BracketConnectorsProps) {
    const [paths, setPaths] = useState<string[]>([]);

    // A passive effect: a layout effect here runs before the parent attaches containerRef.
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const measure = () => {
            const box = container.getBoundingClientRect();
            const next: string[] = [];
            for (const edge of edges) {
                const source = findNode(container, edge.from)?.getBoundingClientRect();
                if (!source) continue;
                const x1 = source.right - box.left;
                const y1 = source.top + source.height / 2 - box.top;
                for (const id of edge.to) {
                    const target = findNode(container, id)?.getBoundingClientRect();
                    if (!target) continue;
                    const x2 = target.left - box.left;
                    const y2 = target.top + target.height / 2 - box.top;
                    const midX = x1 + (x2 - x1) / 2;
                    next.push(`M${x1} ${y1}H${midX}V${y2}H${x2}`);
                }
            }
            setPaths(next);
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(container);
        return () => observer.disconnect();
    }, [containerRef, edges]);

    return (
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
            {paths.map((d, index) => (
                <path key={index} d={d} fill="none" stroke={color} strokeWidth={strokeWidth} />
            ))}
        </svg>
    );
}

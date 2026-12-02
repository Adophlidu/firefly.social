import { type ComponentType, createElement, type ReactElement } from 'react';

import { SilentErrorBoundary } from '#/SilentErrorBoundary.js';

/**
 * Renders `Node` behind its own `SilentErrorBoundary`. The boundary draws no
 * element of its own, so selectors on a node's parent (`Row` looks for a
 * direct `[data-openui-card]` child) see the same tree.
 */
export function isolateNode<P extends object>(Node: ComponentType<P>): (props: P) => ReactElement {
    return function IsolatedOpenUiNode(props: P) {
        return createElement(SilentErrorBoundary, null, createElement(Node, props));
    };
}

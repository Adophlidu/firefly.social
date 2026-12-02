// The only module that imports `@openuidev/react-lang`: the flag has to be set
// before that package is evaluated, and imports run in source order.

import '#/openui/disableDevtools.js';

import { defineComponent as defineOpenUiComponent } from '@openuidev/react-lang';

import { isolateNode } from '#/openui/isolateNode.js';

export { createLibrary, createParser, Renderer, useIsStreaming } from '@openuidev/react-lang';

/**
 * `defineComponent` with every node behind its own error boundary: a node that
 * throws while rendering drops alone, the way a statement the parser cannot
 * read does, instead of taking the rest of the block with it.
 */
export const defineComponent = ((config: Parameters<typeof defineOpenUiComponent>[0]) =>
    defineOpenUiComponent({ ...config, component: isolateNode(config.component) })) as typeof defineOpenUiComponent;

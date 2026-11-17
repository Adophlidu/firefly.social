// The only module that imports `@openuidev/react-lang`: the flag has to be set
// before that package is evaluated, and imports run in source order.

import '#/openui/disableDevtools.js';

export { createLibrary, createParser, defineComponent, Renderer, useIsStreaming } from '@openuidev/react-lang';

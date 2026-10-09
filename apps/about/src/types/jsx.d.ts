import type { JSX as ReactJSX } from 'react';

// Panda CSS 0.42's generated JSX types reference the global `JSX` namespace,
// which React 19's types no longer declare.
declare global {
    namespace JSX {
        type Element = ReactJSX.Element;
        type IntrinsicElements = ReactJSX.IntrinsicElements;
    }
}

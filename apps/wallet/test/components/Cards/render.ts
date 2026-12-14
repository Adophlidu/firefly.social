import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

i18n.load('en', {});
i18n.activate('en');

/** Mounts an element under the Lingui provider into a fresh container; call `unmount` in `afterEach`. */
export function mount(element: ReactElement) {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement('div');
    document.body.append(container);
    const root: Root = createRoot(container);
    const render = (next: ReactElement) => {
        act(() => {
            root.render(createElement(I18nProvider, { i18n }, next));
        });
    };
    render(element);
    return {
        container,
        render,
        unmount() {
            act(() => root.unmount());
            container.remove();
        },
    };
}

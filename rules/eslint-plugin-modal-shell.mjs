/**
 * A modal's title bar comes from `@dimensiondev/ui/Modal` (`title` + `enableClose` / `enableBack`)
 * or from `ModalTitle` when the title is decided below the `Modal` (e.g. by a router inside it).
 * Hand-rolling it as `CloseButton` / `BackButton` / `DialogTitle` inside a bare `<Modal>` lets the
 * padding, button side, size and background drift from every other modal.
 *
 * Only JSX written inside a `<Modal>` in the same file is checked; a header rendered by a child
 * component is left to review. Rules: apps/ui/src/app/guidelines/modal (/ui/guidelines/modal).
 */
const HEADER_PARTS = {
    '@dimensiondev/ui/CloseButton': 'CloseButton',
    '@dimensiondev/ui/BackButton': 'BackButton',
    '@headlessui/react': 'DialogTitle',
};

export default {
    rules: {
        'no-hand-rolled-header': {
            meta: {
                type: 'problem',
                docs: {
                    description: 'Disallow hand-rolled title bars inside @dimensiondev/ui Modal',
                },
                schema: [],
                messages: {
                    handRolled:
                        'Hand-rolled modal header ({{name}}): use Modal `title` with `enableClose` / `enableBack` (or `ModalTitle` when the title lives below the Modal). See /ui/guidelines/modal.',
                },
            },
            create(context) {
                const modalNames = new Set();
                const headerNames = new Set();
                let depth = 0;

                const isModal = (node) => node.name.type === 'JSXIdentifier' && modalNames.has(node.name.name);

                return {
                    ImportDeclaration(node) {
                        const source = node.source.value;
                        for (const specifier of node.specifiers) {
                            if (specifier.type !== 'ImportSpecifier') continue;
                            const imported = specifier.imported.name;
                            if (source === '@dimensiondev/ui/Modal' && imported === 'Modal') {
                                modalNames.add(specifier.local.name);
                            } else if (HEADER_PARTS[source] === imported) {
                                headerNames.add(specifier.local.name);
                            }
                        }
                    },
                    JSXOpeningElement(node) {
                        if (node.name.type !== 'JSXIdentifier') return;
                        if (depth > 0 && headerNames.has(node.name.name)) {
                            context.report({ node, messageId: 'handRolled', data: { name: node.name.name } });
                        }
                    },
                    JSXElement(node) {
                        if (isModal(node.openingElement)) depth += 1;
                    },
                    'JSXElement:exit'(node) {
                        if (isModal(node.openingElement)) depth -= 1;
                    },
                };
            },
        },
    },
};

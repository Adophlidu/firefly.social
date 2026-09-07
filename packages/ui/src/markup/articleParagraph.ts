import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';

const BLANK_TEXT = /^[\s\u00a0\u200b]*$/;

function isBlankText(value: string) {
    return BLANK_TEXT.test(value);
}

function isHostElement(child: ReactElement, tag: string): child is ReactElement<{ children?: ReactNode }> {
    return child.type === tag;
}

export function isBlankMarkupChildren(children: ReactNode): boolean {
    const nodes = Children.toArray(children);
    if (nodes.length === 0) return true;

    return nodes.every((child) => {
        if (typeof child === 'string' || typeof child === 'number') {
            return isBlankText(String(child));
        }
        return isValidElement(child) && isHostElement(child, 'br');
    });
}

export function isStandaloneStrongChildren(children: ReactNode): boolean {
    const nodes = Children.toArray(children);
    let strongCount = 0;

    for (const child of nodes) {
        if (typeof child === 'string' || typeof child === 'number') {
            if (!isBlankText(String(child))) return false;
            continue;
        }

        if (!isValidElement(child)) return false;
        if (isHostElement(child, 'br')) return false;

        if (isHostElement(child, 'strong')) {
            strongCount += 1;
            continue;
        }

        if (isHostElement(child, 'em') && isStandaloneStrongChildren(child.props.children)) {
            strongCount += 1;
            continue;
        }

        return false;
    }

    return strongCount === 1;
}

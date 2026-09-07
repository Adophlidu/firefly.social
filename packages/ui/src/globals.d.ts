declare module '*.svg' {
    const content: React.FunctionComponent<React.SVGAttributes<SVGElement>>;
    export default content;
}

declare module '*.css';

declare module 'unist-util-flatmap' {
    import type { Link, Root, Text } from 'mdast';

    type Node = Text | Link;

    export type TransformFn = (node: Node, index: number, parent: Node | Root | null) => Node[] | null;

    function flatMap(ast: Root, fn: TransformFn): Node[];

    export = flatMap;
}

declare module 'remark-linkify-regex' {
    import type { Root } from 'mdast';

    function linkifyRegex(regex: RegExp): () => (ast: Root) => Root;
    export = linkifyRegex;
}

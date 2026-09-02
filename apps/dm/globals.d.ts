declare module '*.svg' {
    const content: React.FunctionComponent<React.SVGAttributes<SVGElement>>;
    export default content;
}

declare module '*.png' {
    const content: string;
    export default content;
}

declare module '*.css';

declare module '*.svg?url' {
    const content: string;
    export default content;
}

declare module 'dayjs/plugin/relativeTime.js' {
    import type { PluginFunc } from 'dayjs';

    const plugin: PluginFunc;
    export default plugin;
}

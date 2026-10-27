declare module '*.svg' {
    const content: React.FunctionComponent<React.SVGAttributes<SVGElement>>;
    export default content;
}

declare module '*.css';

// iPhone Safari exposes no element fullscreen API; the native video fullscreen is the fallback.
interface HTMLVideoElement {
    webkitEnterFullscreen?(): void;
}

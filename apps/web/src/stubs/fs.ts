// Turbopack browser-condition alias target for the `fs` module (next.config.ts).
// satori 0.33 pulls in harfbuzzjs, whose emscripten preamble statically requires
// 'fs' inside a Node-only branch. That branch never runs in the browser, but
// Turbopack still needs the specifier to resolve in client bundles.
export default {};

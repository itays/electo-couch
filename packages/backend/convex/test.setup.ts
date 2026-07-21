/**
 * convex-test loads function modules through Vite's glob import rather than
 * Node resolution, so every test file hands it this map.
 */
export const modules = import.meta.glob('./**/*.*s')

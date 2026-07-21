/**
 * jsdom implements neither `matchMedia` nor `ResizeObserver`, and an ordinary
 * render of the shell reaches both: `ThemeProvider` resolves `system` through
 * the first, and floating-ui's `autoUpdate` constructs the second the moment a
 * Radix menu opens. Their absence is a `TypeError`, not a degraded answer, so
 * they are installed once for the whole app rather than re-stubbed per file.
 *
 * Both are deliberately inert — they answer "no, and nothing ever changes".
 * Nothing here asserts on where a popover lands, and a test that cares what the
 * OS prefers overrides `matchMedia` itself.
 */

if (!window.matchMedia) {
  window.matchMedia = (media: string) =>
    ({
      media,
      matches: false,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) satisfies MediaQueryList
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

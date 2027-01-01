/** Flags the head script and the modules pass to each other. */
interface Window {
  /** main.ts has started, so the head script keeps the `.js` class. */
  __mkBooted?: boolean;
  /** This page was opened through the page transition. */
  __ptArrive?: boolean;
}

/* Runs in the head, before the first paint. It is a plain script, not a module,
 * because a module would run too late.
 *
 * It opts in to the scripted look so nothing flashes un-revealed. If main.ts
 * never checks in (a blocked or lost module), the opt-in expires, so `.reveal`
 * can never hold the page at opacity 0.
 */
{
  const root = document.documentElement;
  root.classList.add('js');
  setTimeout(() => {
    if (!window.__mkBooted) root.classList.remove('js');
  }, 1500);

  // A page transition is on its way in: paint the frame the last page ended on
  // first, so the new page never flashes underneath the tree.
  try {
    const still = sessionStorage.getItem('mk-pt');
    if (still) {
      sessionStorage.removeItem('mk-pt');
      window.__ptArrive = true;
      if (still.startsWith('data:image/')) root.style.setProperty('--pt-still', `url("${still}")`);
      root.classList.add('pt-boot');
    }
  } catch {
    // Private mode: no transition, the page simply opens.
  }
}

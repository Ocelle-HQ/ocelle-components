// The shell-driven presentation state of ocelle-context-sidebar and ocelle-nav-item (076 T011;
// reviews/conflict-decisions.md decision 2). The state and the helpers leave the component modules so the shell
// imports shared infrastructure instead of another component's private module (R6); the helper parameters are
// structural (`{ requestUpdate(): void }`) so this module imports no component class.

/** The shell's temporary presentation of a nav item. */
export interface NavItemPresentation {
  readonly compact: boolean | undefined;
  readonly chrome: boolean;
}

export const compactSidebars = new WeakSet<object>();

export const shellPresentation = new WeakMap<object, NavItemPresentation>();

/** @internal Applies shell-owned presentation without changing any standalone inputs. */
export function setContextSidebarCompact(sidebar: { requestUpdate(): void }, compact: boolean): void {
  if (compact === compactSidebars.has(sidebar)) return;
  if (compact) compactSidebars.add(sidebar);
  else compactSidebars.delete(sidebar);
  sidebar.requestUpdate();
}

/** @internal Sets the shell's temporary compact and chrome presentation together. */
export function setNavItemPresentation(item: { requestUpdate(): void }, compact: boolean | undefined, chrome: boolean): void {
  shellPresentation.set(item, { compact, chrome });
  item.requestUpdate();
}

/** @internal Sets the shell's temporary compact presentation independently. */
export function setNavItemCompact(item: { requestUpdate(): void }, compact: boolean | undefined): void {
  setNavItemPresentation(item, compact, shellPresentation.get(item)?.chrome ?? false);
}
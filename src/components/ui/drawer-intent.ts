type Reveal = typeof import("./drawer-reveal").revealDrawer;
let cached: Reveal | undefined;
let loading: Promise<Reveal> | undefined;

export function readyDrawerReveal() { return cached; }

export function loadDrawerReveal() {
  return loading ??= import("./drawer-reveal").then(module => cached = module.revealDrawer).catch(error => {
    loading = undefined;
    throw error;
  });
}

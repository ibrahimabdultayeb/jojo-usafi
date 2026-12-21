/** A font swap can move an anchor without resizing its container. */
export function afterFontsReady(measure: () => void) {
  let mounted = true;
  void document.fonts?.ready.then(() => {
    if (mounted) measure();
  });
  return () => { mounted = false; };
}

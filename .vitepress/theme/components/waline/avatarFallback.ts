const avatarSelector =
  "[data-waline] .wl-user > img.wl-user-avatar, [data-waline] .wl-avatar > .wl-login-nick > img";

/** Keep Waline's source unless an avatar image cannot load. */
export function installWalineAvatarFallback(doc: Document, fallback: string): () => void {
  const ImageElement = doc.defaultView?.HTMLImageElement;
  if (!ImageElement) return () => {};
  const fallbackURL = new URL(fallback, doc.baseURI).href;

  const useFallback = (target: EventTarget | null) => {
    if (
      target instanceof ImageElement &&
      target.matches(avatarSelector) &&
      target.src !== fallbackURL
    ) {
      target.src = fallbackURL;
    }
  };

  const onImageError = (event: Event) => useFallback(event.target);
  // Image errors do not bubble. Capture also covers Waline's teleported annotation cards.
  doc.addEventListener("error", onImageError, true);
  for (const image of doc.querySelectorAll<HTMLImageElement>(avatarSelector)) {
    if (image.complete && image.naturalWidth === 0) useFallback(image);
  }

  return () => doc.removeEventListener("error", onImageError, true);
}

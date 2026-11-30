/**
 * On phones and tablets, go fullscreen and lock to landscape. Must be called from a
 * user gesture (a tap). Android Chrome honours both; iOS Safari ignores them, which is
 * why the portrait guard in globals.css exists. Never throws.
 */
export async function enterLandscape(): Promise<void> {
  if (typeof window === "undefined") return;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (!touch) return;

  try {
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    }
  } catch {
    /* not allowed here: fine */
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: "landscape") => Promise<void>;
    };
    await orientation.lock?.("landscape");
  } catch {
    /* unsupported (iOS) or not fullscreen: the portrait guard covers it */
  }
}

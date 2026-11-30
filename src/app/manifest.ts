import type { MetadataRoute } from "next";

/** Installed to a home screen, the app opens fullscreen and locked to landscape. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyNextBirth",
    short_name: "MyNextBirth",
    description: "Choose the world of your next birth. Then live the life you are given.",
    start_url: "/",
    display: "fullscreen",
    orientation: "landscape",
    background_color: "#F4ECDD",
    theme_color: "#F4ECDD",
  };
}

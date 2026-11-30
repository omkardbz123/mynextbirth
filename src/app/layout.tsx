import type { Metadata, Viewport } from "next";
import { Karla, Young_Serif, Courier_Prime } from "next/font/google";
import "./globals.css";
import { getPublicSiteUrl, getSiteName } from "@/lib/env";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
import { Soundtrack } from "@/components/atmosphere/Soundtrack";

/** Body: a warm, slightly quirky grotesque. */
const body = Karla({
  variable: "--font-body",
  subsets: ["latin"],
});

/** Display: a storybook serif with soft, inky curves. */
const display = Young_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

/** Labels and captions: typewriter. */
const type = Courier_Prime({
  variable: "--font-type",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const siteUrl = getPublicSiteUrl();
const siteName = getSiteName();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — An ethical thought experiment`,
    template: `%s · ${siteName}`,
  },
  description:
    "An interactive ethical thought experiment: choose the Earth of your next birth, then discover which life you may receive. Anonymous, reflective, and free of login.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    url: siteUrl,
    siteName,
    title: `${siteName} — An ethical thought experiment`,
    description:
      "Imagine your next birth. Choose an Earth. Discover which life you might receive.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — An ethical thought experiment`,
    description:
      "Imagine your next birth. Choose an Earth. Discover which life you might receive.",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: siteUrl,
  },
};

export const viewport: Viewport = {
  themeColor: "#F4ECDD",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dawn">
      <body className={`${body.variable} ${display.variable} ${type.variable} font-sans antialiased`}>
        {/* The stage is always landscape: on a phone held upright it is drawn turned sideways. */}
        <div id="stage" className="stage">
          <div id="stage-scroll" className="stage-scroll">{children}</div>
          <Soundtrack />
          <ConsentAnalytics />
        </div>
      </body>
    </html>
  );
}

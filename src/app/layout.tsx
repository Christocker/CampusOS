import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

// Not preloaded: Apple devices use their system font and should never fetch it.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "CampusOS",
  description: "A self-hosted student operating system for managing academic life.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "CampusOS" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F6F3" },
    { media: "(prefers-color-scheme: dark)", color: "#060B08" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

// Runs before first paint: weak devices and data-saver users get solid bars
// instead of live blur. (iPhones don't report memory and handle blur well.)
const detectLite = `(function(n,d){if((n.deviceMemory&&n.deviceMemory<=4)||n.hardwareConcurrency<=2||(n.connection&&n.connection.saveData))d.dataset.lite=""})(navigator,document.documentElement)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: detectLite }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

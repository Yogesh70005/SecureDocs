import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import SpaceLayer from "@/components/space/space-layer";
import GlowInit from "@/components/glow/glow-init";
import PwaInstall from "@/components/pwa-install";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "SecureDocs — Your documents, thoughtfully secure",
  description: "A calmer, more secure home for your documents and everyday PDF tools.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SecureDocs",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body>
        <SpaceLayer />
        <GlowInit />
        <PwaInstall />
        {children}
      </body>
    </html>
  );
}

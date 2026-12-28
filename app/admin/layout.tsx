import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["600", "700"] });

export const metadata: Metadata = {
  title: { default: "Boganti Admin", template: "%s · Boganti Admin" },
  robots: { index: false, follow: false },
  icons: { icon: "/media/favicon.png" },
};

export const viewport: Viewport = { themeColor: "#161514" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className="bg-white">
      <body className={`${inter.variable} ${playfair.variable} bg-muted/40 font-sans`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}

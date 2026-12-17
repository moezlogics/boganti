import "./globals.css";

/**
 * The public site (app/[locale]/layout.tsx) and the admin
 * (app/admin/layout.tsx) each render their own <html> element.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import localFont from "next/font/local";
import "./globals.css";
import Providers from "./providers";

const lineSeed = localFont({
  src: [
    {
      path: "../public/fonts/LINESeedSansTH_W_Rg.woff2",
      weight: "100 600",
      style: "normal",
    },
    {
      path: "../public/fonts/LINESeedSansTH_W_XBd.woff2",
      weight: "700 900",
      style: "normal",
    },
  ],
  variable: "--font-line-seed",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
});

export const metadata = {
  title: "Social CRM — AI Omnichannel Platform",
  description: "Enterprise Social CRM Platform for Thai SME & Enterprise",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="th" suppressHydrationWarning className={lineSeed.variable}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

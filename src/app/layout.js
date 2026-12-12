import { Plus_Jakarta_Sans, JetBrains_Mono, Space_Grotesk, Manrope } from "next/font/google";
import { THEME_BOOT } from "@/lib/brandTheme";
import { PosDemoProvider } from "@/context/PosDemoContext";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["500", "600", "700", "800"], display: "swap" });

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

export const metadata = {
  title: "ZERO100 PC CAFE • Self-Order POS",
  description: "White-label self-order POS, kasir KDS, and owner admin demo for gaming lounges.",
};

export const viewport = {
  colorScheme: "light dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${grotesk.variable} ${manrope.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <PosDemoProvider>
          <ToastProvider>{children}</ToastProvider>
        </PosDemoProvider>
      </body>
    </html>
  );
}

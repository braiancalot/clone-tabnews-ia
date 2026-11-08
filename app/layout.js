import { Atkinson_Hyperlegible, DM_Mono, Young_Serif } from "next/font/google";
import "./globals.css";

const sans = Atkinson_Hyperlegible({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-sans" });
const mono = DM_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-mono" });
const serif = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--font-serif" });

export const metadata = {
  title: "Toque do Claude Code",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${mono.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}

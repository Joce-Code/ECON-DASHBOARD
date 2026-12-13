import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import AppleMotionShell from "@/components/AppleMotionShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Focus Tracker | Observabilidade Econômica Brasil",
  description:
    "Painel de observabilidade macroeconômica (BCB/SGS e Boletim Focus), acompanhamento de ativos da B3 e simulador de retorno real.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-theme="dark">
      <body className="min-h-screen flex flex-col font-sans antialiased">
        <AppleMotionShell>{children}</AppleMotionShell>
        <Analytics />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PraVerif",
  description: "Pemeriksa berkas klaim BPJS sebelum diajukan ulang",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white font-sans text-zinc-900">
        <p className="bg-amber-100 px-6 py-1.5 text-center text-sm text-amber-950">Data sintetis. Bukan data pasien sungguhan.</p>
        {children}
      </body>
    </html>
  );
}

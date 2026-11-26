import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leren met Catemo",
  description: "Leer Catemo gebruiken met korte modules die je meteen in de app doet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body className="min-h-screen antialiased">
        <main className="mx-auto w-full max-w-3xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}

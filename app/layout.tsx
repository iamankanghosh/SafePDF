import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafePDF — Privacy-First File Compressor",
  description: "Compress PDFs and images locally in your browser. No uploads, no servers, complete privacy for sensitive documents.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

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
      <head>
        {/* Prevent flash: apply saved theme before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const saved = localStorage.getItem('theme');
                if (saved === 'dark') {
                  document.documentElement.setAttribute('data-theme', 'dark');
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

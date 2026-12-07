import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OpenShelf — Digital Library & E-Reader',
  description: 'Store, organize, read, annotate, and download your books across devices.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

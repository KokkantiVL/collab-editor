import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CollabEdit - Real-Time Collaborative Editor',
  description: 'A real-time collaborative text editor with multi-cursor presence and offline support',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased">{children}</body>
    </html>
  );
}

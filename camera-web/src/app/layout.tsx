import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CameraStream — Live Viewer',
  description: 'View your phone camera live over local WiFi. No internet required.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

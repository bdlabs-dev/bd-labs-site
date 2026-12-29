import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const title = 'BD Labs | Independent Software Studio';
const description =
  'See how Ben Donaldson builds useful apps and experiments with new technology at BD Labs. Get in touch about a project or an idea.';

const image = {
  url: '/brand/bd-labs-social.png',
  width: 1200,
  height: 630,
  alt: 'BD Labs — Independent software studio',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://labs.bendonaldson.dev/'),
  title,
  description,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    siteName: 'BD Labs',
    url: '/',
    title,
    description,
    images: [image],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [image],
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

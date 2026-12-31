import type { Metadata } from 'next';
import Link from 'next/link';
import Container from '@/components/layout/container';
import SiteFrame from './site-frame';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found | BD Labs',
  description: null,
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return (
    <SiteFrame>
      <main id="main" tabIndex={-1} className={styles.missing}>
        <Container>
          <div className={styles.figure} aria-hidden="true" />
          <h1>
            <span className="sr-only">404 — </span>
            Page not found<span>.</span>
          </h1>
          <p>This page may have moved, or the link may be out of date.</p>
          <div className={styles.actions}>
            <Link href="/" className={styles.home}>
              <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none">
                <path
                  d="M17 10H3m6-6-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back to BD Labs
            </Link>
            <Link href="/#contact" className={styles.report}>
              Report a broken link
            </Link>
          </div>
        </Container>
      </main>
    </SiteFrame>
  );
}

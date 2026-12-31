import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import Container from '@/components/layout/container';
import styles from './page.module.css';

type SiteFrameProps = {
  children: ReactNode;
  home?: boolean;
};

export default function SiteFrame({ children, home = false }: SiteFrameProps) {
  const root = home ? '' : '/';

  return (
    <div className={styles.site} id="top">
      <a className={styles.skip} href="#main">
        Skip to content
      </a>

      <header className={styles.header}>
        <Container>
          <div className={styles.bar}>
            <a href={`${root}#top`} aria-label="BD Labs home">
              <Image
                className={styles.logo}
                src="/brand/bd-labs-dark.svg"
                alt="BD Labs"
                width={125}
                height={28}
              />
            </a>
            <nav aria-label="Main">
              <a href={`${root}#about`}>About</a>
              <a href={`${root}#portfolio`}>Portfolio</a>
              <a href={`${root}#contact`}>Contact</a>
            </nav>
          </div>
        </Container>
      </header>

      {children}

      <footer>
        <Container>
          <div className={styles.bar}>
            <span>© 2026 BD Labs · Ben Donaldson</span>
            <div className={styles.footerLinks}>
              {home ? (
                <Link href="/privacy">Privacy Policy</Link>
              ) : (
                <Link href="/">Back to home</Link>
              )}
              <a href="#top">
                Back to top <span aria-hidden="true">↑</span>
              </a>
            </div>
          </div>
        </Container>
      </footer>
    </div>
  );
}

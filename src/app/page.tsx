import Image from 'next/image';
import Container from '@/components/layout/container';
import LabField from './lab-field';
import Portfolio from './portfolio';
import styles from './page.module.css';

export default function Home() {
  return (
    <div className={styles.site} id="top">
      <a className={styles.skip} href="#main">
        Skip to content
      </a>

      <header className={styles.header}>
        <Container>
          <div className={styles.bar}>
            <a href="#top" aria-label="BD Labs home">
              <Image
                className={styles.logo}
                src="/brand/bd-labs-dark.svg"
                alt="BD Labs"
                width={125}
                height={28}
              />
            </a>
            <nav aria-label="Main">
              <a href="#about">About</a>
              <a href="#portfolio">Portfolio</a>
              <a href="#contact">Contact</a>
            </nav>
          </div>
        </Container>
      </header>

      <LabField className={styles.field} />

      <main id="main" tabIndex={-1}>
        <section aria-labelledby="intro" className={styles.hero}>
          <Container>
            <div className={styles.copy}>
              <p className={styles.label}>Independent software studio</p>
              <h1 id="intro">
                Inside <span>BD Labs.</span>
              </h1>
              <p className={styles.lead}>
                I&apos;m Ben Donaldson. BD Labs is where I build useful apps and explore new ideas.
              </p>
              <a className={styles.primary} href="#about">
                Explore the lab <span aria-hidden="true">↓</span>
              </a>
            </div>
          </Container>
          <div className={styles.guide} aria-hidden="true">
            <span>↓ Scroll to explore</span>
            <span>Aperture · 01 / 04</span>
          </div>
        </section>

        <section aria-labelledby="about-title" id="about">
          <Container>
            <div className={styles.about}>
              <div className={styles.copy}>
                <p className={styles.label}>02 / About</p>
                <h2 id="about-title">How I work.</h2>
                <p className={styles.lead}>
                  I start with a tool I wish I had. I build a small version and use it myself. It’s
                  how I find out where a new language or framework actually helps.
                </p>
                <a className={styles.link} href="#portfolio">
                  See the portfolio <span aria-hidden="true">↓</span>
                </a>
              </div>
              <div id="vortex" className={styles.art} aria-hidden="true" />
            </div>
          </Container>
        </section>

        <Portfolio />

        <section aria-labelledby="contact-title" id="contact" className={styles.contact}>
          <Container>
            <div id="monogram" className={styles.art} aria-hidden="true" />
            <div className={styles.copy}>
              <p className={styles.label}>04 / Contact</p>
              <h2 id="contact-title">Get in touch.</h2>
              <a className={styles.link} href="mailto:labs@bendonaldson.dev">
                labs@bendonaldson.dev <span aria-hidden="true">↗</span>
              </a>
            </div>
          </Container>
        </section>
      </main>

      <footer>
        <Container>
          <div className={styles.bar}>
            <span>BD Labs · Ben Donaldson</span>
            <a href="#top">
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
        </Container>
      </footer>
    </div>
  );
}

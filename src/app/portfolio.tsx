import Container from '@/components/layout/container';
import styles from './page.module.css';

type Project = {
  title: string;
  summary: string;
  href: string;
};

const publishedProjects: Project[] = [];

export default function Portfolio() {
  return (
    <section id="portfolio" className={styles.portfolio} aria-labelledby="portfolio-title">
      <Container>
        <div id="monogram" className={styles.art} aria-hidden="true" />

        <div className={styles.copy}>
          <p className={styles.label}>03 / Portfolio</p>
          <h2 id="portfolio-title">Lab projects.</h2>

          {publishedProjects.length === 0 ? (
            <div className={styles.glass}>
              <p className={styles.message}>Coming soon</p>
            </div>
          ) : (
            <ul className={styles.projects}>
              {publishedProjects.map((project) => (
                <li key={project.href} className={styles.project}>
                  <h3>
                    <a href={project.href}>
                      {project.title} <span aria-hidden="true">↗</span>
                    </a>
                  </h3>
                  <p>{project.summary}</p>
                </li>
              ))}
            </ul>
          )}

          <a className={styles.link} href="#contact">
            Get in touch <span aria-hidden="true">↓</span>
          </a>
        </div>
      </Container>
    </section>
  );
}

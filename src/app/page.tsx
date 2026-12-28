import Image from 'next/image';
import Container from '@/components/layout/container';

export default function Home() {
  return (
    <main className="lab-grid flex flex-1 items-center py-24">
      <Container>
        <div className="flex flex-col items-center gap-8 text-center">
          <Image src="/brand/bd-labs.svg" alt="BD Labs" width={180} height={40} />

          <div className="flex flex-col items-center gap-5">
            <p className="text-label">Independent Software Studio</p>

            <h1 className="heading-display max-w-3x1">BD Labs</h1>

            <p className="text-lead max-w-x1 mx-auto text-balance">
              I&apos;m Ben Donaldson. BD Labs is where I build useful applications, explore new
              technologies, and experiment with ideas.
            </p>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row">
            <a href="mailto:labs@bendonaldson.dev" className="btn-primary">
              Get in touch
            </a>

            <a
              href="https://github.com/bdlabs-dev"
              className="btn-secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </Container>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import Container from '@/components/layout/container';
import SiteFrame from '../site-frame';
import styles from './page.module.css';

const title = 'Privacy Policy | BD Labs';
const description =
  'How BD Labs handles website visits, contact form submissions and email, and how to request a copy, correction or deletion of your information.';
const images = [
  {
    url: '/brand/bd-labs-social.png',
    width: 1200,
    height: 630,
    alt: 'BD Labs — Independent software studio',
  },
];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/privacy' },
  openGraph: {
    type: 'website',
    siteName: 'BD Labs',
    url: '/privacy',
    title,
    description,
    images,
  },
  twitter: { card: 'summary_large_image', title, description, images },
};

export default function PrivacyPage() {
  return (
    <SiteFrame>
      <main id="main" tabIndex={-1} className={styles.policy}>
        <Container>
          <article>
            <h1>Privacy Policy</h1>
            <time dateTime="2026-12-30">Effective December 30, 2026</time>
            <p>
              I&apos;m Ben Donaldson, the developer behind <Link href="/">BD&nbsp;Labs</Link>. This
              policy explains how I handle your personal information when you visit this website or
              contact me.
            </p>

            <h2>Information I collect</h2>
            <p>
              When you visit, the site processes your IP address, approximate location, browser
              details and the pages you request.
            </p>
            <p>
              The contact form requires your email address and a message. Your name is optional. If
              you email me directly, I receive your message, sender details and any attachments.
            </p>

            <h2>How I use and share information</h2>
            <p>
              I use your contact details to reply to your message. Service providers help me run the
              site and manage inquiries.
            </p>
            <ul>
              <li>
                <strong>Web hosting providers</strong> deliver pages, process contact form
                submissions and help secure the site.
              </li>
              <li>
                <strong>Email providers</strong> deliver messages and store our correspondence.
              </li>
              <li>
                <strong>Abuse prevention services</strong> briefly store your IP address and
                submission identifiers to limit spam and prevent duplicate messages.
              </li>
            </ul>
            <p>I do not sell personal information or share it for targeted advertising.</p>

            <h2>Cookies and tracking</h2>
            <p>
              This site uses no advertising or analytics cookies. I use aggregate search reports to
              see how often the site appears in search results and how many clicks it receives.
            </p>
            <p>
              I do not track you across websites or allow third parties to do so through this site.
              Browser “Do Not Track” signals do not change how the site works.
            </p>

            <h2>How long I keep information</h2>
            <p>
              I keep routine inquiries and replies for{' '}
              <strong>12 months after our last exchange</strong>. At my next manual review, I move
              them to Trash. I may keep messages longer for ongoing projects, disputes or legal
              obligations.
            </p>
            <p>Copies may remain temporarily in Trash, backups or service logs.</p>

            <h2>Privacy questions and requests</h2>
            <p>
              Email <a href="mailto:privacy@bendonaldson.dev">privacy@bendonaldson.dev</a> with
              questions or to request a copy, correction or deletion of your information. I may need
              to verify your identity before acting on your request.
            </p>
            <p>
              I&apos;ll update this page and its effective date when the policy changes. I&apos;ll
              also announce significant changes on the BD Labs homepage.
            </p>
          </article>
        </Container>
      </main>
    </SiteFrame>
  );
}

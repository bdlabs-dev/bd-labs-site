'use client';

import { useEffect, useRef } from 'react';
import { createField } from './field';

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

export default function LabField({ className }: { className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const site = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    const header = site?.querySelector('header');
    const about = document.getElementById('about');
    const portfolio = document.getElementById('portfolio');
    const contact = document.getElementById('contact');
    const vortex = document.getElementById('vortex');
    const mark = document.getElementById('monogram');
    if (
      !canvas ||
      !site ||
      !context ||
      !header ||
      !about ||
      !portfolio ||
      !contact ||
      !vortex ||
      !mark
    )
      return;

    const draw = createField(context);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const shortScreen = window.matchMedia('(max-height: 30rem)');
    let frame = 0;
    let previous: number[] = [];

    const render = (...args: Parameters<typeof draw>) => {
      const [w, h] = args;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const inputs = [scale, ...args];
      if (inputs.every((value, i) => value === previous[i])) return;

      const width = Math.round(w * scale);
      const height = Math.round(h * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, w, h);
      draw(...args);
      previous = inputs;
    };

    const paint = () => {
      frame = 0;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;

      if (reduce.matches || !vortex.offsetWidth) {
        render(w, h, 0, w / 2, h / 2, 0.3 * w);
        return;
      }

      // Measure the native anchor destinations, including the sticky header.
      // Convert each section's position to a scroll destination.
      const y = window.scrollY;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const start = header.offsetHeight;
      const stop = (section: HTMLElement) => section.getBoundingClientRect().top + y - start;

      const aboutY = Math.max(1, stop(about));
      const portfolioY = Math.max(aboutY + 1, stop(portfolio));
      const contactY = Math.max(portfolioY + 1, Math.min(end, stop(contact)));

      const toAbout = clamp(y / aboutY);
      const toPortfolio = clamp((y - aboutY) / (portfolioY - aboutY));
      const toContact = clamp((y - portfolioY) / (contactY - portfolioY));
      const stage = toAbout + toPortfolio + toContact;

      // Only the About → Portfolio interval moves the center of the cloud.
      const blend = toPortfolio * toPortfolio * (3 - 2 * toPortfolio);
      const mix = (from: number, to: number) => from + (to - from) * blend;

      const v = vortex.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      const x = mix(v.left + v.width / 2, m.left + m.width / 2);
      const centerY = mix(v.top + y - aboutY + v.height / 2, m.top + y - portfolioY + m.height / 2);

      render(w, h, stage, x, centerY, mix(v.width, m.width));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const updateMotion = () => {
      site.toggleAttribute('data-motion', !reduce.matches);
      window.removeEventListener('scroll', schedule);
      if (!reduce.matches && !shortScreen.matches) {
        window.addEventListener('scroll', schedule, { passive: true });
      }
      schedule();
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(site);
    observer.observe(canvas);
    window.addEventListener('resize', schedule);
    reduce.addEventListener('change', updateMotion);
    shortScreen.addEventListener('change', updateMotion);
    updateMotion();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduce.removeEventListener('change', updateMotion);
      shortScreen.removeEventListener('change', updateMotion);
      site.removeAttribute('data-motion');
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

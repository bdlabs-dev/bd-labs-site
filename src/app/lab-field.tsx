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
    const contact = document.getElementById('contact');
    const vortex = document.getElementById('vortex');
    const mark = document.getElementById('monogram');
    if (!canvas || !site || !context || !header || !about || !contact || !vortex || !mark) return;

    const draw = createField(context);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;

    const paint = () => {
      frame = 0;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;

      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(w * scale);
      const height = Math.round(h * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, w, h);

      if (reduce.matches || !vortex.offsetWidth) {
        draw(w, h, 0, w / 2, h / 2, 0.3 * w);
        return;
      }

      // Measure the native anchor destinations, including the sticky header.
      const y = window.scrollY;
      const start = header.offsetHeight;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const a = Math.max(1, about.getBoundingClientRect().top + y - start);
      const b = Math.max(a + 1, Math.min(end, contact.getBoundingClientRect().top + y - start));
      const first = clamp(y / a);
      const second = clamp((y - a) / (b - a));
      const blend = second * second * (3 - 2 * second);
      const mix = (from: number, to: number) => from + (to - from) * blend;

      const v = vortex.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      const x = mix(v.left + v.width / 2, m.left + m.width / 2);
      const centerY = mix(v.top + y - a + v.height / 2, m.top + y - b + m.height / 2);

      draw(w, h, first + second, x, centerY, mix(v.width, m.width));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const updateMotion = () => {
      site.toggleAttribute('data-motion', !reduce.matches);
      window.removeEventListener('scroll', schedule);
      if (!reduce.matches) window.addEventListener('scroll', schedule, { passive: true });
      schedule();
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(site);
    observer.observe(canvas);
    window.addEventListener('resize', schedule);
    reduce.addEventListener('change', updateMotion);
    updateMotion();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduce.removeEventListener('change', updateMotion);
      site.removeAttribute('data-motion');
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

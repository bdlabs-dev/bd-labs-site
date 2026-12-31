import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://labs.bendonaldson.dev/' },
    { url: 'https://labs.bendonaldson.dev/privacy' },
  ];
}

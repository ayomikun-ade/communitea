import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Shared recaps and the studio stay out of search through their noindex tags. They are not
    // blocked here: link-preview bots (X, WhatsApp) obey robots.txt and would lose the card.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/'] },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}

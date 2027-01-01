import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

export const SeoHead: React.FC<{ titleOverride?: string; descOverride?: string }> = ({
  titleOverride,
  descOverride,
}) => {
  const { pathname } = useLocation();
  const { siteSettings } = useSite();

  useEffect(() => {
    const seo = siteSettings.seo;
    const routeMeta = seo.routes?.[pathname];
    const title = titleOverride || routeMeta?.title || seo.siteTitle;
    const desc = descOverride || routeMeta?.description || seo.siteDescription;
    document.title = title;

    const ensureMeta = (name: string, content: string, isProp = false) => {
      const sel = isProp ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let el = document.head.querySelector(sel) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        if (isProp) el.setAttribute('property', name);
        else el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    ensureMeta('description', desc);
    if (seo.keywords) ensureMeta('keywords', seo.keywords);
    ensureMeta('robots', seo.robotsPolicy || 'index, follow');
    ensureMeta('og:title', title, true);
    ensureMeta('og:description', desc, true);
    if (seo.ogImageUrl) ensureMeta('og:image', seo.ogImageUrl, true);
  }, [pathname, siteSettings.seo, titleOverride, descOverride]);

  return null;
};

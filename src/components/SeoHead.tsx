import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

export const SeoHead: React.FC<{ titleOverride?: string; descriptionOverride?: string }> = ({
  titleOverride,
  descriptionOverride,
}) => {
  const { pathname } = useLocation();
  const { siteSettings, brand, catalog } = useSite();
  const { seo } = siteSettings;

  useEffect(() => {
    const routeSeo = seo.routes[pathname];
    const title = titleOverride || routeSeo?.title || seo.siteTitle || brand.brandName;
    const description =
      descriptionOverride || routeSeo?.description || seo.siteDescription || brand.tagline;

    document.title = title;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', seo.keywords);
    upsertMeta('name', 'robots', seo.robotsPolicy || 'index, follow');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');
    if (seo.ogImageUrl) {
      upsertMeta('property', 'og:image', seo.ogImageUrl);
    }
    if (seo.googleSiteVerification) {
      upsertMeta('name', 'google-site-verification', seo.googleSiteVerification);
    }

    const baseUrl = (seo.canonicalBaseUrl || window.location.origin).replace(/\/$/, '');
    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.rel = 'canonical';
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.href = `${baseUrl}${pathname}`;

    const schemaId = 'dfc-jsonld-schema';
    let scriptEl = document.getElementById(schemaId) as HTMLScriptElement | null;
    if (seo.enableJsonLdSchema) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = schemaId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FurnitureStore',
        name: brand.brandName,
        description,
        url: baseUrl,
        telephone: brand.conciergePhone,
        email: brand.conciergeEmail,
        priceRange: '₹₹₹₹',
        address: {
          '@type': 'PostalAddress',
          streetAddress: brand.studioAddress,
          addressLocality: 'Jaipur',
          addressRegion: 'Rajasthan',
          postalCode: '302004',
          addressCountry: 'IN',
        },
        makesOffer: catalog.pillars.map((p) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Product',
            name: `${brand.brandName} ${p.name}`,
            description: p.summary,
          },
          priceCurrency: 'INR',
          price: p.startingPriceInr,
        })),
      };
      scriptEl.textContent = JSON.stringify(jsonLd);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [pathname, seo, brand, catalog.pillars, titleOverride, descriptionOverride]);

  return null;
};

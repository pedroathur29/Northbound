import { defineConfig } from 'vite';

/*
 * Photography is served from the Unsplash image CDN, which resizes and
 * re-encodes on the fly (AVIF/WebP via auto=format). In the markup an image
 * is written as  <img data-u="photo-id" data-w="..." ...>  and this plugin
 * expands it at build time into src + a responsive srcset, so the HTML that
 * ships is plain and works without JavaScript.
 */
const WIDTHS = [480, 800, 1200, 1600, 2200];
const cdn = (id, w) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;

function unsplashImages() {
  return {
    name: 'northbound-unsplash-images',
    transformIndexHtml(html) {
      const preloads = [];
      const out = html.replace(/<img([^>]*?)\sdata-u="([^"]+)"([^>]*)>/g, (_, a, id, b) => {
        const attrs = a + b;
        const max = Number((attrs.match(/data-max="(\d+)"/) || [])[1] || 2200);
        const widths = WIDTHS.filter((w) => w <= max);
        const srcset = widths.map((w) => `${cdn(id, w)} ${w}w`).join(', ');
        const fallback = cdn(id, Math.min(1200, max));
        const clean = attrs.replace(/\sdata-max="\d+"/, '');
        // the preload is written from the same list, so it can never ask for another size
        if (/fetchpriority="high"/.test(attrs)) {
          const sizes = (attrs.match(/sizes="([^"]+)"/) || [])[1] || '100vw';
          preloads.push(`<link rel="preload" as="image" fetchpriority="high" href="${fallback}" imagesrcset="${srcset}" imagesizes="${sizes}" />`);
        }
        return `<img${clean} src="${fallback}" srcset="${srcset}">`;
      });
      return out.replace('<!-- preload-images -->', preloads.join('\n    '));
    },
  };
}

export default defineConfig({
  plugins: [unsplashImages()],
  build: { target: 'es2020', cssMinify: true },
});

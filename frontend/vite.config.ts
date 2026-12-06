import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import preact from '@preact/preset-vite';
import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite';

function buildProductionCsp(html: string, allowStripe: boolean): string {
  const styleHashes: string[] = [];
  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const cssText = match[1];
    if (cssText !== undefined && cssText.trim().length > 0) {
      const digest = createHash('sha256').update(cssText, 'utf8').digest('base64');
      styleHashes.push(`'sha256-${digest}'`);
    }
  }

  const scriptHashes: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1] ?? '';
    const jsText = match[2] ?? '';
    if (!/\bsrc\s*=/i.test(attrs) && jsText.trim().length > 0) {
      const digest = createHash('sha256').update(jsText, 'utf8').digest('base64');
      scriptHashes.push(`'sha256-${digest}'`);
    }
  }

  const scriptSrc = [
    "'self'",
    ...(allowStripe ? ['https://js.stripe.com'] : []),
    ...scriptHashes,
  ].join(' ');
  const styleSrc = ["'self'", ...styleHashes].join(' ');
  const connectSrc = allowStripe ? "'self' https://api.stripe.com" : "'self'";
  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    "font-src 'self'",
    "img-src 'self' https: data:",
    `connect-src ${connectSrc}`,
    ...(allowStripe ? ['frame-src https://js.stripe.com https://hooks.stripe.com'] : []),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  return directives.join('; ');
}

function productionHeadEnhancements(): Plugin {
  const frontendRoot = fileURLToPath(new URL('.', import.meta.url)).replace(/\\/g, '/');
  return {
    name: 'royal-market-production-head',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const normalizedPath = ctx.filename.replace(/\\/g, '/');
        const relativePath = normalizedPath.startsWith(frontendRoot)
          ? normalizedPath.slice(frontendRoot.length)
          : normalizedPath;
        const allowStripe = relativePath === 'checkout.html' || relativePath === 'order.html';
        const cspValue = buildProductionCsp(html, allowStripe);
        const tags: HtmlTagDescriptor[] = [
          {
            tag: 'meta',
            attrs: {
              'http-equiv': 'Content-Security-Policy',
              content: cspValue,
            },
            injectTo: 'head-prepend',
          },
        ];

        if (ctx.bundle) {
          const primaryFontAssets = Object.keys(ctx.bundle).filter(
            (fileName) =>
              fileName.endsWith('.woff2') &&
              (fileName.includes('source-serif-4-latin-wght-normal') ||
                fileName.includes('source-sans-3-latin-wght-normal')),
          );

          for (const fileName of primaryFontAssets) {
            tags.push({
              tag: 'link',
              attrs: {
                rel: 'preload',
                as: 'font',
                type: 'font/woff2',
                href: `/${fileName}`,
                crossorigin: true,
              },
              injectTo: 'head',
            });
          }
        }

        return tags;
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiProxyTarget = env['API_PROXY_TARGET']?.trim() || 'http://localhost:5126';

  return {
    appType: 'mpa',
    plugins: [preact(), productionHeadEnhancements()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          product: fileURLToPath(new URL('./product.html', import.meta.url)),
          cart: fileURLToPath(new URL('./cart.html', import.meta.url)),
          checkout: fileURLToPath(new URL('./checkout.html', import.meta.url)),
          orders: fileURLToPath(new URL('./orders.html', import.meta.url)),
          order: fileURLToPath(new URL('./order.html', import.meta.url)),
          login: fileURLToPath(new URL('./login.html', import.meta.url)),
          signup: fileURLToPath(new URL('./signup.html', import.meta.url)),
          profile: fileURLToPath(new URL('./profile.html', import.meta.url)),
          admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)),
          adminDashboard: fileURLToPath(new URL('./admin/dashboard.html', import.meta.url)),
          adminProduct: fileURLToPath(new URL('./admin/product.html', import.meta.url)),
          adminCategories: fileURLToPath(new URL('./admin/categories.html', import.meta.url)),
          adminTags: fileURLToPath(new URL('./admin/tags.html', import.meta.url)),
          adminOrders: fileURLToPath(new URL('./admin/orders.html', import.meta.url)),
          adminOrder: fileURLToPath(new URL('./admin/order.html', import.meta.url)),
        },
      },
    },
  };
});

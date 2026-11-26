import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function pawmarketStandaloneHtml(): Plugin {
  return {
    name: 'pawmarket-standalone-html',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // Strip dev-only Live Server fallback from production HTML
        let out = html.replace(/<script data-vite-dev-fallback>[\s\S]*?<\/script>\s*/gi, '');
        // Convert module script to classic defer script so dist/index.html works over BOTH http:// and file://
        let scriptTag = '';
        out = out.replace(/<script\s+type="module"\s+crossorigin\s+src="([^"]+)"[^>]*><\/script>\s*/gi, (_m, src: string) => {
          scriptTag = `<script defer src="${src}"></script>`;
          return '';
        });
        out = out.replace(/<link\s+rel="stylesheet"\s+crossorigin\s+href="([^"]+)"[^>]*>/gi, '<link rel="stylesheet" href="$1">');
        if (scriptTag) {
          out = out.replace('</body>', `  ${scriptTag}\n  </body>`);
        }
        return out;
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), pawmarketStandaloneHtml()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        format: 'iife',
        codeSplitting: false,
        entryFileNames: 'assets/app-[hash].js',
        assetFileNames: 'assets/app-[hash][extname]',
      },
    },
  },
});

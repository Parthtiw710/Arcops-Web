import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    // Target modern browsers only — smaller output, no legacy polyfills.
    // Cloudflare Pages serves modern browsers so this is safe.
    target: 'esnext',
    // Split CSS per chunk so dashboard CSS doesn't block landing page render.
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          // ── Heavy isolated libs — each gets its own chunk ──────────────────
          // @xyflow/react (schema visualizer) — ~400KB, only used on one route
          if (id.includes('@xyflow')) return 'xyflow';

          // lenis (smooth scroll) — only used on landing/marketing pages
          if (id.includes('lenis')) return 'lenis';

          // recharts (dashboard charts) — only used in dashboard
          if (id.includes('recharts')) return 'recharts';

          // TanStack libs — shared across routes but not needed on landing
          if (id.includes('@tanstack')) return 'tanstack';

          // lucide icons — tree-shaken but large, isolate for caching
          if (id.includes('lucide-react')) return 'icons';

          // Supabase — only used in specific auth flows
          if (id.includes('@supabase')) return 'supabase';

          // ConnectRPC — only used in dbmux/storage API calls
          if (id.includes('@connectrpc') || id.includes('@bufbuild')) return 'connectrpc';

          // ── React core — always needed, cache aggressively ─────────────────
          if (
            id.includes('react/') ||
            id.includes('react-dom/') ||
            id.includes('react-router-dom')
          ) return 'vendor-react';

          // Everything else — generic vendor chunk
          return 'vendor';
        },
      },
    },
  },
});

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    server: {
      proxy: {
        '/api': process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8000',
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // AI Studio can disable HMR while it edits generated files.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {'@': process.cwd()},
    },
  };
});

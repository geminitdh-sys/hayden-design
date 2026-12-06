import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH ?? '/',
    plugins: [react(), tailwindcss(), {
      name: 'local-portrait-model',
      // Vite serves root assets in development; explicitly retain the same
      // relative URL in production without duplicating the source GLB.
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'assets/model/model.glb',
          source: readFileSync(path.resolve(__dirname, 'assets/model/model.glb')),
        });
      },
    }],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          projects: path.resolve(__dirname, 'projects.html'),
        },
        output: {
          // Separate shared runtimes without pulling the lazy Three.js scene into the entry.
          manualChunks(id) {
            const modulePath = id.replace(/\\/g, '/');
            if (/\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(modulePath)) {
              return 'react-vendor';
            }
            if (/\/node_modules\/(motion|framer-motion|motion-dom|motion-utils)\//.test(modulePath)) {
              return 'motion-vendor';
            }
            if (/\/node_modules\/three\/src\/(math\/|constants\.js$)/.test(modulePath)) {
              return 'three-math';
            }
            if (/\/node_modules\/three\/src\//.test(modulePath)) {
              return 'three-vendor';
            }
          },
        },
      },
    },
    resolve: {
      alias: [
        { find: '@', replacement: path.resolve(__dirname, '.') },
        // Use the equivalent ESM source graph so the lazy renderer can be split.
        // Exact matching leaves three/addons imports resolved by the package.
        { find: /^three$/, replacement: path.resolve(__dirname, 'node_modules/three/src/Three.js') },
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

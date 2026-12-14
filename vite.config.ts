import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH ?? '/',
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          projects: path.resolve(__dirname, 'projects.html'),
          conningStudio: path.resolve(__dirname, 'projects/conning-display/studio/index.html'),
          silicolife: path.resolve(__dirname, 'projects/silicolife/index.html'),
          porsche: path.resolve(__dirname, 'projects/porsche/index.html'),
          soma: path.resolve(__dirname, 'projects/soma/index.html'),
          aeris: path.resolve(__dirname, 'projects/aeris/index.html'),
          lumina: path.resolve(__dirname, 'projects/lumina/index.html'),
          su7: path.resolve(__dirname, 'su7/index.html'),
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
            // Shader source is shared by the gallery and cockpit and can be cached independently.
            if (/\/node_modules\/three\/src\/renderers\/shaders\/.*\.glsl\.js$/.test(modulePath)) {
              return 'three-shaders';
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

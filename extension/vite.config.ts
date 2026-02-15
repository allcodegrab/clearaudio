import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';
import { copyFileSync, existsSync, mkdirSync } from 'fs';

/**
 * Custom plugin to copy ONNX Runtime WASM files to dist/assets
 * These files are required for Transformers.js to work offline
 */
function copyOnnxWasmFiles(): Plugin {
  return {
    name: 'copy-onnx-wasm',
    closeBundle() {
      const assetsDir = resolve(__dirname, 'dist/assets');
      if (!existsSync(assetsDir)) {
        mkdirSync(assetsDir, { recursive: true });
      }

      // Copy ONNX WASM files from @huggingface/transformers
      const transformersDistDir = resolve(
        __dirname,
        'node_modules/@huggingface/transformers/dist'
      );

      const filesToCopy = [
        'ort-wasm-simd-threaded.jsep.wasm',
        'ort-wasm-simd-threaded.jsep.mjs',
      ];

      for (const file of filesToCopy) {
        const src = resolve(transformersDistDir, file);
        const dest = resolve(assetsDir, file);
        if (existsSync(src)) {
          copyFileSync(src, dest);
          console.log(`Copied ${file} to dist/assets/`);
        } else {
          console.warn(`Warning: ${file} not found in ${transformersDistDir}`);
        }
      }
    },
  };
}

/**
 * Vite configuration for ClearAudio Chrome Extension
 *
 * This configuration handles:
 * - Multiple entry points (background, content, popup, options, offscreen)
 * - Preact JSX transformation
 * - Path aliases matching tsconfig.json
 * - Chrome extension specific build settings
 *
 * Note: Content script uses IIFE format since Chrome content scripts
 * don't support ES modules.
 */
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';

  return {
    plugins: [preact(), copyOnnxWasmFiles()],

    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@/shared': resolve(__dirname, 'src/shared'),
        '@/background': resolve(__dirname, 'src/background'),
        '@/content': resolve(__dirname, 'src/content'),
        '@/popup': resolve(__dirname, 'src/popup'),
        '@/options': resolve(__dirname, 'src/options'),
        '@/detection': resolve(__dirname, 'src/detection'),
        '@/models': resolve(__dirname, 'src/models'),
        '@/wordlists': resolve(__dirname, 'src/wordlists'),
      },
    },

    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: isDev,
      minify: isDev ? false : 'esbuild',

      rollupOptions: {
        input: {
          // Background service worker
          background: resolve(__dirname, 'src/background/index.ts'),

          // Content script is built separately with IIFE format
          // See vite.config.content.ts

          // Popup UI
          popup: resolve(__dirname, 'src/popup/index.html'),

          // Options page
          options: resolve(__dirname, 'src/options/index.html'),

          // Offscreen document for audio processing
          offscreen: resolve(__dirname, 'src/offscreen/index.html'),

          // Onboarding / Welcome page
          onboarding: resolve(__dirname, 'src/onboarding/index.html'),
        },

        output: {
          // Use flat structure for extension compatibility
          entryFileNames: (chunkInfo) => {
            // Keep JS files at root level for manifest compatibility
            return `${chunkInfo.name}.js`;
          },

          chunkFileNames: 'chunks/[name]-[hash].js',

          assetFileNames: (assetInfo) => {
            // Keep CSS and other assets organized
            const name = assetInfo.name ?? 'asset';
            if (name.endsWith('.css')) {
              return 'styles/[name][extname]';
            }
            return 'assets/[name]-[hash][extname]';
          },

          // Ensure proper module format for background/pages (ES modules)
          format: 'es',
        },
      },

      // Target modern browsers (Chrome 120+)
      target: 'esnext',

      // Chunk size warning threshold
      chunkSizeWarningLimit: 1000,
    },

    // Define global constants
    define: {
      __DEV__: JSON.stringify(isDev),
      __VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.1.0'),
    },

    // Development server (for popup/options preview)
    server: {
      port: 5173,
      strictPort: true,
      hmr: {
        port: 5173,
      },
    },

    // Optimize dependencies
    optimizeDeps: {
      include: ['preact', 'preact/hooks', 'idb'],
      exclude: [],
    },

    // Enable esbuild for faster builds
    esbuild: {
      // Keep function names for better debugging
      keepNames: true,
      // Legal comments handling
      legalComments: 'none',
    },
  };
});

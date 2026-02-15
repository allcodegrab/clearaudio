import { defineConfig } from 'vite';
import { resolve } from 'path';

/**
 * Vite configuration for Content Script (IIFE format)
 *
 * Content scripts in Chrome extensions cannot use ES modules,
 * so we build them separately with IIFE format.
 */
export default defineConfig(({ mode }) => {
  const isDev = mode === 'development';

  return {
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@/shared': resolve(__dirname, 'src/shared'),
        '@/content': resolve(__dirname, 'src/content'),
      },
    },

    build: {
      outDir: 'dist',
      emptyOutDir: false, // Don't clear - main build runs first
      sourcemap: isDev,
      minify: isDev ? false : 'esbuild',

      rollupOptions: {
        input: {
          content: resolve(__dirname, 'src/content/index.ts'),
        },

        output: {
          entryFileNames: '[name].js',
          // IIFE format required for content scripts
          format: 'iife',
        },
      },

      // Target modern browsers (Chrome 116+)
      target: 'esnext',
    },

    // Define global constants
    define: {
      __DEV__: JSON.stringify(isDev),
      __VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.1.0'),
    },
  };
});

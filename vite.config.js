import { defineConfig, transformWithEsbuild } from 'vite';
import { reactRouter } from '@react-router/dev/vite';

const apiProxyTarget = process.env.VITE_DEV_API_PROXY_TARGET || 'http://localhost:8080';
const legacyJsxInJs = () => ({
  name: 'legacy-jsx-in-js',
  enforce: 'pre',
  transform(code, id) {
    if (!/\/src\/.*\.js$/.test(id)) {
      return null;
    }

    return transformWithEsbuild(code, id, {
      jsx: 'automatic',
      loader: 'jsx',
    });
  },
});

export default defineConfig({
  plugins: [legacyJsxInJs(), reactRouter()],
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': apiProxyTarget,
    },
  },
});

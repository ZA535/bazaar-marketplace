import { defineConfig, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

const API = process.env.VITE_API_PROXY || 'http://localhost:5000';

/**
 * This project writes React components in .js files (not .jsx).
 * Vite only parses JSX in .jsx files by default, so this plugin compiles
 * JSX inside src/**\/*.js before the other plugins see it.
 */
function jsxInJs() {
  let dev = false;
  return {
    name: 'jsx-in-js',
    enforce: 'pre',
    configResolved(config) {
      dev = config.command === 'serve';
    },
    async transform(code, id) {
      const file = id.split('?')[0];
      if (!/\/src\/.+\.js$/.test(file) || file.includes('/node_modules/')) return null;
      const result = await transformWithOxc(code, file, {
        lang: 'jsx',
        jsx: { runtime: 'automatic', development: dev },
      });
      return { code: result.code, map: result.map };
    },
  };
}

export default defineConfig({
  plugins: [jsxInJs(), react()],
  // Let the dependency scanner read JSX in .js files too.
  optimizeDeps: { rolldownOptions: { moduleTypes: { '.js': 'jsx' } } },
  build: {
    rolldownOptions: {
      output: {
        // Keep big libraries in their own cached files.
        codeSplitting: {
          groups: [
            { name: 'mui', test: /node_modules[\\/](@mui|@emotion)/ },
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|axios|socket\.io-client|engine\.io-client)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': API,
      '/uploads': API,
      '/socket.io': { target: API, ws: true },
    },
  },
});

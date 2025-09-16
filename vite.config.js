import {defineConfig} from 'vite';
import {nodePolyfills} from 'vite-plugin-node-polyfills';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [
    nodePolyfills({
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
      protocolImports: true,
    }),
    basicSsl()
  ],
  server: {
    port: 3005,
    https: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  }
});
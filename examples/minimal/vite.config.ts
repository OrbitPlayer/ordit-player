import { defineConfig } from 'vite';
import path from 'node:path';

const repoRoot = path.resolve(__dirname, '../../');

export default defineConfig({
  server: {
    port: 5174,
    fs: { allow: [repoRoot] }
  },
  resolve: {
    alias: {
      '@orbit-player/core': path.resolve(__dirname, '../../packages/core/dist')
    }
  }
});


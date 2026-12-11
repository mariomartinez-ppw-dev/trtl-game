import { defineConfig } from 'vite';

// GitHub Pages serves the project from /trtl-game/, so every built asset path
// must be prefixed with it. The dev server uses the same base for parity.
export default defineConfig({
  base: '/trtl-game/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});

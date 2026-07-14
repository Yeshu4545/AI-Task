import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'build' ? '/AI-Task/' : '/',
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
}));

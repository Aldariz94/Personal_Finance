import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite subir la carpeta dist/ a cualquier subdominio o subcarpeta (Hostinger)
export default defineConfig({
  plugins: [react()],
  base: './',
});

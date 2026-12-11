import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const proxy = {
    '/inwonder': {
      target: env.INWONDER_PROXY_TARGET || 'https://phumyhung.inwonder.vn',
      changeOrigin: true,
    },
  };
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    build: {
      rollupOptions: {
        output: { manualChunks: { three: ['three', 'three/examples/jsm/renderers/CSS3DRenderer.js'] } },
      },
    },
  };
});

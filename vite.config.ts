import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwindcss()],build:{rollupOptions:{output:{manualChunks:{three:['three','three/examples/jsm/renderers/CSS3DRenderer.js'],cropper:['react-cropper','cropperjs']}}}}});

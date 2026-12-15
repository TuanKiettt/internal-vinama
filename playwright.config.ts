import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',timeout:45000,use:{baseURL:'http://127.0.0.1:5173',channel:'msedge',launchOptions:{args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']},permissions:['camera']},webServer:[
  {command:'npm run dev -- --port 5173 --strictPort',url:'http://127.0.0.1:5173',reuseExistingServer:true,env:{VITE_ENABLE_AI_GENERATION:'false'}},
  {command:'npm run dev -- --port 5174 --strictPort',url:'http://127.0.0.1:5174',reuseExistingServer:false,env:{VITE_ENABLE_AI_GENERATION:'true',VITE_SUPABASE_ANON_KEY:'test-anon',VITE_API_URL1:''}},
],workers:1});

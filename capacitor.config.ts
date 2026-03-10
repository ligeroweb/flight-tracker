import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ohmstek.aerotrack',
  appName: 'AeroTrack',
  webDir: 'out', // You can change this if statically exporting from Next.js
  server: {
    // For local development, point directly to the running Next.js dev server!
    // url: "http://localhost:3000",
    cleartext: true
  }
};

export default config;

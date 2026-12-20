import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.securedocs.app",
  appName: "SecureDocs",
  webDir: "out",
  server: {
    url: "https://securedocs-phi.vercel.app",
    cleartext: false,
  },
};

export default config;

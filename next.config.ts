import type { NextConfig } from "next";

// Endurecimiento básico. Sin CSP de scripts: exigiría nonces, que fuerzan render dinámico
// y anulan cacheComponents/PPR.
const securityHeaders = [
  // Nadie puede enmarcar la web (clickjacking sobre el panel del organizador).
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (desarrollo/tests) carga WASM y datos desde su propio paquete.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Solo afecta a `next dev`: permite probar desde el móvil en la red de casa
  // (http://192.168.x.x:3000 o <mac>.local). Sin esto Next bloquea los chunks
  // de desarrollo, la página no hidrata y los botones no responden.
  allowedDevOrigins: ["192.168.*.*", "*.local"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

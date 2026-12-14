import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (desarrollo/tests) carga WASM y datos desde su propio paquete.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Solo afecta a `next dev`: permite probar desde el móvil en la red de casa
  // (http://192.168.x.x:3000 o <mac>.local). Sin esto Next bloquea los chunks
  // de desarrollo, la página no hidrata y los botones no responden.
  allowedDevOrigins: ["192.168.*.*", "*.local"],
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

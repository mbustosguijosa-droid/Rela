import type { NextConfig } from "next";

/** Cabeceras de seguridad para todas las páginas. */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // Nadie puede meter Rela dentro de otra web (clickjacking) ni cambiar la base de los enlaces
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      // Las imágenes del proxy nunca pueden ejecutar nada aunque llegara un archivo malicioso
      { source: "/api/img", headers: [
        ...securityHeaders.filter((h) => h.key !== "Content-Security-Policy"),
        { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
      ] },
      { source: "/((?!api/img$).*)", headers: securityHeaders },
    ];
  },
  // Guarda en el móvil las páginas ya visitadas 30 s: volver atrás o repetir es instantáneo
  experimental: { staleTimes: { dynamic: 30, static: 300 } },
  // La tipografía de las imágenes para compartir viaja con las funciones del servidor
  outputFileTracingIncludes: { "/**": ["./assets/**/*"] },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn-images.dzcdn.net" },
      { protocol: "https", hostname: "e-cdns-images.dzcdn.net" },
    ],
  },
};

export default nextConfig;

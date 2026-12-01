/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  transpilePackages: ["@sitezeka/hesap", "@sitezeka/eslestirme", "@sitezeka/fatura", "@sitezeka/takvim", "@sitezeka/asistan", "@sitezeka/genel-kurul", "@sitezeka/muhasebe", "@sitezeka/iletisim"],
  // Demo arama motorlarına kapalı: her yanıtta noindex.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }];
  },
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
  // packages/eslestirme kaynağı "./x.js" ile .ts dosyalarını içe aktarır (NodeNext); webpack'in bunu .ts'e çözmesi için.
  webpack: (config) => {
    config.resolve.extensionAlias = { ".js": [".ts", ".tsx", ".js"], ".mjs": [".mts", ".mjs"] };
    return config;
  },
};
export default nextConfig;

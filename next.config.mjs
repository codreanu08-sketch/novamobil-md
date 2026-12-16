const host = process.env.SUPABASE_URL?.trim().match(/^https:\/\/([a-z0-9-]+\.supabase\.co)(?:\/|$)/i)?.[1];
const folder="/storage/v1/object/public/novamobil-media/catalog/";
export default {
  env:{NEXT_PUBLIC_NOVA_MEDIA:host?"https://"+host+folder:""},
  images:{remotePatterns:host?[{protocol:"https",hostname:host,port:"",pathname:folder+"*",search:""}]:[]},
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  async redirects() {
    return [{ source: "/", destination: "/ro", permanent: false }];
  },
};

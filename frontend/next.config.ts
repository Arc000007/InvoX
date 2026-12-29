import type { NextConfig } from "next";

const demo = process.env.NEXT_PUBLIC_DEMO === "1";
const target = process.env.DEMO_BACKEND;
if (demo && !target) throw new Error("Set DEMO_BACKEND for the isolated preview");
const nextConfig: NextConfig = {
  output: process.env.LOCAL_PREVIEW === "1" ? undefined : "standalone",
  poweredByHeader: false,
  async rewrites() {
    return demo ? [{source:"/api/:path*",destination:target+"/api/:path*"}] : [];
  },
  async redirects() {
    return demo ? ["/register","/vendor/register","/verify-otp"].map(source=>({source,destination:"/login",permanent:false})) : [];
  },
  async headers() {
    return demo ? [{source:"/:path*",headers:[
      {key:"Content-Security-Policy",value:"default-src 'self'; connect-src 'self' wss://*.sarvam.ai; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'self'"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"X-Content-Type-Options",value:"nosniff"}
    ]}] : [];
  },
};
export default nextConfig;

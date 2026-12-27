/** @type {import('next').NextConfig} */
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig = {
  output: staticExport ? "export" : "standalone",
  poweredByHeader: false,
  trailingSlash: staticExport,
  skipTrailingSlashRedirect: !staticExport,
  images: staticExport ? { unoptimized: true } : undefined,
  serverExternalPackages: [
    "@electric-sql/pglite",
    "pg",
    "@aws-sdk/client-s3",
    "@aws-sdk/client-sesv2",
    "@aws-sdk/s3-request-presigner",
  ],
};

export default nextConfig;

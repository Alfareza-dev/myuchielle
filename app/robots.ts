import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://myuchielle.vercel.app";

  return {
    rules: [
      {
        // Allow public pages to be indexed
        userAgent: "*",
        allow: ["/", "/product/"],
        disallow: ["/admin", "/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

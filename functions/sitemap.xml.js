const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const SITE_URL = "https://madhupurnews.com";

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function onRequest() {
  try {
    const endpoint = new URL("/rest/v1/articles", SUPABASE_URL);
    endpoint.searchParams.set("select", "slug,published_at");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("order", "published_at.desc");

    const response = await fetch(endpoint.toString(), {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: "Bearer " + SUPABASE_ANON_KEY
      }
    });

    if (!response.ok) {
      return new Response("সংবাদ তালিকা লোড করা যায়নি।", {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const articles = await response.json();
    const today = new Date().toISOString().slice(0, 10);
    const urls = [];

    urls.push(
      "  <url>\n" +
      "    <loc>" + SITE_URL + "/</loc>\n" +
      "    <lastmod>" + today + "</lastmod>\n" +
      "    <changefreq>daily</changefreq>\n" +
      "    <priority>1.0</priority>\n" +
      "  </url>"
    );

    for (const article of articles) {
      if (!article.slug) continue;

      const articleUrl =
        SITE_URL + "/article.html?slug=" +
        encodeURIComponent(article.slug);

      const date = article.published_at
        ? new Date(article.published_at)
        : null;

      const lastmod =
        date && !Number.isNaN(date.getTime())
          ? date.toISOString().slice(0, 10)
          : today;

      urls.push(
        "  <url>\n" +
        "    <loc>" + xmlEscape(articleUrl) + "</loc>\n" +
        "    <lastmod>" + lastmod + "</lastmod>\n" +
        "    <changefreq>weekly</changefreq>\n" +
        "    <priority>0.8</priority>\n" +
        "  </url>"
      );
    }

    const sitemap =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.join("\n") +
      "\n</urlset>";

    return new Response(sitemap, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300"
      }
    });

  } catch (error) {
    return new Response("Sitemap তৈরি করা যায়নি।", {
      status: 500,
      headers: {
        "Content-Type": "text/plain; charset=utf-8"
      }
    });
  }
}

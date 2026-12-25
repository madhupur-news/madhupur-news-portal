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
    endpoint.searchParams.set("select", "slug");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("order", "published_at.desc");
    endpoint.searchParams.set("limit", "50000");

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
    // Keep static URLs aligned with the real public file paths and canonical tags.
    const urls = new Set([
      SITE_URL + "/",
      SITE_URL + "/madhupur-news/",
      SITE_URL + "/about.html",
      SITE_URL + "/editorial-policy.html",
      SITE_URL + "/correction-policy.html"
    ]);

    for (const article of articles) {
      if (!article.slug) continue;
      urls.add(
        SITE_URL + "/article?slug=" + encodeURIComponent(article.slug)
      );
    }

    const entries = Array.from(urls).map((url) =>
      "  <url>\n" +
      "    <loc>" + xmlEscape(url) + "</loc>\n" +
      "  </url>"
    );

    const sitemap =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      entries.join("\n") +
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

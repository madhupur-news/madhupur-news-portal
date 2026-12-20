const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const SITE_URL = "https://madhupurnews.com";
const PUBLICATION_NAME = "মধুপুরের সকল নিউজ";

function xmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function onRequest() {
  try {
    // Google News sitemaps must contain only articles published in the last 48 hours.
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const endpoint = new URL("/rest/v1/articles", SUPABASE_URL);
    endpoint.searchParams.set("select", "slug,title,published_at");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("published_at", "gte." + cutoff.toISOString());
    endpoint.searchParams.set("order", "published_at.desc");
    endpoint.searchParams.set("limit", "1000");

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
    const now = Date.now();
    const entries = [];

    for (const article of articles) {
      if (!article.slug || !article.title || !article.published_at) continue;
      const published = new Date(article.published_at);
      if (Number.isNaN(published.getTime())) continue;
      if (published.getTime() > now || published < cutoff) continue;

      const articleUrl = SITE_URL + "/article?slug=" + encodeURIComponent(article.slug);
      entries.push(
        "  <url>\n" +
        "    <loc>" + xmlEscape(articleUrl) + "</loc>\n" +
        "    <news:news>\n" +
        "      <news:publication>\n" +
        "        <news:name>" + xmlEscape(PUBLICATION_NAME) + "</news:name>\n" +
        "        <news:language>bn</news:language>\n" +
        "      </news:publication>\n" +
        "      <news:publication_date>" + published.toISOString() + "</news:publication_date>\n" +
        "      <news:title>" + xmlEscape(article.title) + "</news:title>\n" +
        "    </news:news>\n" +
        "  </url>"
      );
    }

    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" ' +
      'xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
      entries.join("\n") +
      "\n</urlset>";

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300"
      }
    });
  } catch (error) {
    return new Response("News sitemap তৈরি করা যায়নি।", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const SITE_URL = "https://madhupurnews.com";

export async function onRequest({ request, env }) {
  try {
    const requestUrl = new URL(request.url);
    const slug = requestUrl.searchParams.get("slug");

    if (!slug) {
      return new Response("সংবাদের ঠিকানা পাওয়া যায়নি", {
        status: 400
      });
    }

    const supabaseUrl = env.SUPABASE_URL || SUPABASE_URL;
    const supabaseKey = env.SUPABASE_ANON_KEY || SUPABASE_KEY;

    const apiUrl = new URL("/rest/v1/articles", supabaseUrl);

    apiUrl.searchParams.set(
      "select",
      "title,category,excerpt,body,image_url,published_at,slug"
    );
    apiUrl.searchParams.set("slug", `eq.${slug}`);
    apiUrl.searchParams.set("status", "eq.published");

    const result = await fetch(apiUrl.toString(), {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    });

    if (!result.ok) {
      return new Response("সংবাদ লোড করা যায়নি", {
        status: 502
      });
    }

    const articles = await result.json();
    const article = articles[0];

    if (!article) {
      return new Response("সংবাদ পাওয়া যায়নি", {
        status: 404
      });
    }

    const title = article.title || "মধুপুরের সকল নিউজ";

    const description = String(
      article.excerpt || article.body || title
    )
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .slice(0, 160);

    const image = article.image_url
      ? new URL(article.image_url, requestUrl.origin).toString()
      : "";

    const canonical = new URL('/share/article?slug=' + encodeURIComponent(slug), SITE_URL).toString();

    const escapeHTML = (value) =>
      String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

    const html = `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">

<title>${escapeHTML(title)} | মধুপুরের সকল নিউজ</title>

<meta name="description" content="${escapeHTML(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">

<meta property="og:type" content="article">
<meta property="og:site_name" content="মধুপুরের সকল নিউজ">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:image" content="${escapeHTML(image)}">
<meta property="og:image:alt" content="${escapeHTML(title)}">
<meta property="og:url" content="${escapeHTML(canonical)}">

<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHTML(title)}">
<meta name="twitter:description" content="${escapeHTML(description)}">
<meta name="twitter:image" content="${escapeHTML(image)}">

<link rel="canonical" href="${escapeHTML(canonical)}">
</head>

<body>
<h1>${escapeHTML(title)}</h1>
<p>${escapeHTML(description)}</p>
${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(title)}" style="max-width:100%;height:auto;">` : ""}
<p>
<a href="${escapeHTML(new URL('/article?slug=' + encodeURIComponent(slug), SITE_URL).toString())}">সম্পূর্ণ সংবাদ পড়ুন</a>
</p>
</body>
</html>`;

    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300"
      }
    });

  } catch (error) {
    return new Response("সংবাদ লোড করতে সমস্যা হয়েছে।", {
      status: 500
    });
  }
}

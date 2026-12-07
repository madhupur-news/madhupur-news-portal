export default async (request, context) => {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug");

  if (!slug) {
    return new Response("সংবাদের ঠিকানা পাওয়া যায়নি", {
      status: 400
    });
  }

  const supabaseUrl = Netlify.env.get("SUPABASE_URL");
  const supabaseKey = Netlify.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseKey) {
    return new Response("Supabase configuration missing", {
      status: 500
    });
  }

  const apiUrl =
    `${supabaseUrl}/rest/v1/articles` +
    `?select=title,category,excerpt,body,image_url,published_at,slug` +
    `&slug=eq.${encodeURIComponent(slug)}` +
    `&status=eq.published`;

  const result = await fetch(apiUrl, {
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
  const description = (article.excerpt || article.body || title)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 160);

  const image = article.image_url || "";
  const canonical =
    `https://madhupur-news-portal.netlify.app/article.html?slug=${encodeURIComponent(article.slug)}`;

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
<meta property="og:type" content="article">
<meta property="og:title" content="${escapeHTML(title)}">
<meta property="og:description" content="${escapeHTML(description)}">
<meta property="og:image" content="${escapeHTML(image)}">
<meta property="og:url" content="${escapeHTML(canonical)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHTML(title)}">
<meta name="twitter:description" content="${escapeHTML(description)}">
<meta name="twitter:image" content="${escapeHTML(image)}">
<meta http-equiv="refresh" content="0;url=${escapeHTML(canonical)}">
</head>
<body>
<h1>${escapeHTML(title)}</h1>
<p>${escapeHTML(description)}</p>
<a href="${escapeHTML(canonical)}">সম্পূর্ণ সংবাদ পড়ুন</a>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
};

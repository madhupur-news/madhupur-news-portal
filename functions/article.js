const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const SITE_URL = "https://madhupurnews.com";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function upsertMeta(html, attribute, name, content) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const existing = tags.find((tag) =>
    tag.includes(attribute + '="' + name + '"') ||
    tag.includes(attribute + "='" + name + "'")
  );
  const replacement = '<meta ' + attribute + '="' + escapeHTML(name) +
    '" content="' + escapeHTML(content) + '">';
  if (existing) return html.replace(existing, replacement);
  return html.replace("</head>", "  " + replacement + "\n</head>");
}

function jsonForHTML(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function onRequest({ request, env }) {
  const requestUrl = new URL(request.url);
  const slug = requestUrl.searchParams.get("slug");

  // Permanently redirect the obsolete launch-story URL to its published slug.
  const legacySlugs = {
    "মধুপুরের-সকল-নিউজের-আনুষ্ঠানিক-যাত্রা-শুরু-1796643973255": "মধুপুরের-সকল-নিউজের-আনুষ্ঠানিক-যাত্রা-শুরু-1797108765843"
  };
  if (legacySlugs[slug]) {
    const destination = new URL(request.url);
    destination.searchParams.set("slug", legacySlugs[slug]);
    return Response.redirect(destination.toString(), 301);
  }

  if (!slug) {
    return new Response("সংবাদের ঠিকানা পাওয়া যায়নি।", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  try {
    const supabaseUrl = env.SUPABASE_URL || SUPABASE_URL;
    const supabaseKey = env.SUPABASE_ANON_KEY || SUPABASE_KEY;
    const endpoint = new URL("/rest/v1/articles", supabaseUrl);
    endpoint.searchParams.set(
      "select",
      "id,title,category,excerpt,body,image_url,gallery_urls,published_at,slug"
    );
    endpoint.searchParams.set("slug", "eq." + slug);
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("limit", "1");

    const response = await fetch(endpoint.toString(), {
      headers: {
        apikey: supabaseKey,
        Authorization: "Bearer " + supabaseKey
      }
    });

    if (!response.ok) {
      return new Response("সংবাদ সাময়িকভাবে লোড করা যাচ্ছে না।", {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const articles = await response.json();
    const article = articles[0];

    if (!article) {
      return new Response("সংবাদ পাওয়া যায়নি।", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Robots-Tag": "noindex"
        }
      });
    }

    // Fetch published stories from the same category to provide crawlable internal links.
    let relatedArticles = [];
    try {
      const relatedEndpoint = new URL("/rest/v1/articles", supabaseUrl);
      relatedEndpoint.searchParams.set("select", "title,slug,category,published_at");
      relatedEndpoint.searchParams.set("status", "eq.published");
      relatedEndpoint.searchParams.set("slug", "neq." + (article.slug || slug));
      if (article.category) {
        relatedEndpoint.searchParams.set("category", "eq." + article.category);
      }
      relatedEndpoint.searchParams.set("order", "published_at.desc");
      relatedEndpoint.searchParams.set("limit", "5");

      const relatedResponse = await fetch(relatedEndpoint.toString(), {
        headers: {
          apikey: supabaseKey,
          Authorization: "Bearer " + supabaseKey
        }
      });
      if (relatedResponse.ok) {
        const relatedData = await relatedResponse.json();
        relatedArticles = Array.isArray(relatedData) ? relatedData : [];
      }

      // Older stories may have no recent articles in their category.
      // Fall back to the latest published stories so every article can link onward.
      if (relatedArticles.length < 5) {
        const fallbackEndpoint = new URL("/rest/v1/articles", supabaseUrl);
        fallbackEndpoint.searchParams.set("select", "title,slug,category,published_at");
        fallbackEndpoint.searchParams.set("status", "eq.published");
        fallbackEndpoint.searchParams.set("slug", "neq." + (article.slug || slug));
        fallbackEndpoint.searchParams.set("order", "published_at.desc");
        fallbackEndpoint.searchParams.set("limit", "5");

        const fallbackResponse = await fetch(fallbackEndpoint.toString(), {
          headers: {
            apikey: supabaseKey,
            Authorization: "Bearer " + supabaseKey
          }
        });

        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          const existingSlugs = new Set(relatedArticles.map((item) => item.slug));
          const fallbackArticles = Array.isArray(fallbackData) ? fallbackData : [];
          relatedArticles = relatedArticles.concat(
            fallbackArticles.filter((item) => item.slug && !existingSlugs.has(item.slug))
          ).slice(0, 5);
        }
      }
    } catch (relatedError) {
      // Related links are optional; never prevent the main article from rendering.
    }

    // Reuse the existing article page so its styling and reader interactions remain intact.
    if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return new Response("স্ট্যাটিক পেজ লোড করা যাচ্ছে না।", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const assetResponse = await env.ASSETS.fetch(
      new Request(new URL("/article.html", requestUrl.origin))
    );

    if (!assetResponse.ok) {
      return new Response("সংবাদ পেজের টেমপ্লেট পাওয়া যায়নি।", {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    let html = await assetResponse.text();
    const title = cleanText(article.title) || "মধুপুরের সকল নিউজ";
    const description = cleanText(article.excerpt || article.body || title).slice(0, 160);
    const canonical = SITE_URL + "/article?slug=" + encodeURIComponent(article.slug || slug);
    const body = cleanText(article.body);
    const excerpt = cleanText(article.excerpt);
    const image = article.image_url || "";
    const published = article.published_at
      ? new Date(article.published_at).toISOString()
      : "";

    const renderedStory = [
      '<p class="muted">' + escapeHTML(article.category || "সংবাদ") + '</p>',
      '<h1>' + escapeHTML(title) + '</h1>',
      '<div class="article-meta">',
      '<span>✍️ লেখক: নিজস্ব প্রতিবেদক</span>',
      published ? '<span>📅 প্রকাশ: ' + escapeHTML(new Date(published).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true })) + '</span>' : "",
      '<span>📂 বিভাগ: ' + escapeHTML(article.category || "সাধারণ") + '</span>',
      '</div>',
      image ? '<img class="story-image" src="' + escapeHTML(image) + '" alt="' + escapeHTML(title) + '" fetchpriority="high" decoding="async">' : "",
      excerpt && excerpt !== body ? '<p class="story-excerpt">' + escapeHTML(excerpt) + '</p>' : "",
      body ? '<div class="story-body">' + escapeHTML(body) + '</div>' : "",
      relatedArticles.length
        ? '<section class="related-news" aria-labelledby="related-news-title" style="margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb"><h2 id="related-news-title">আরও পড়ুন</h2><ul>' +
          relatedArticles.map((item) => {
            const relatedTitle = cleanText(item.title);
            const relatedSlug = String(item.slug || "");
            if (!relatedTitle || !relatedSlug) return "";
            return '<li><a href="/article?slug=' + encodeURIComponent(relatedSlug) + '">' +
              escapeHTML(relatedTitle) + '</a></li>';
          }).filter(Boolean).join("") +
          '</ul></section>'
        : ""
    ].join("\n");

    html = html.replace(
      /<title>[\s\S]*?<\/title>/i,
      "<title>" + escapeHTML(title) + " | মধুপুরের সকল নিউজ</title>"
    );
    html = html.replace(
      /<main\s+id=["']story["'][^>]*>[\s\S]*?<\/main>/i,
      '<main id="story">' + renderedStory + '</main>'
    );

    const canonicalTag = '<link rel="canonical" href="' + escapeHTML(canonical) + '">';
    if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else {
      html = html.replace("</head>", canonicalTag + "\n</head>");
    }

    html = upsertMeta(html, "name", "description", description);
    html = upsertMeta(html, "property", "og:type", "article");
    html = upsertMeta(html, "property", "og:title", title + " | মধুপুরের সকল নিউজ");
    html = upsertMeta(html, "property", "og:description", description);
    html = upsertMeta(html, "property", "og:url", canonical);
    html = upsertMeta(html, "property", "og:image", image);
    html = upsertMeta(html, "name", "twitter:card", "summary_large_image");
    html = upsertMeta(html, "name", "twitter:title", title + " | মধুপুরের সকল নিউজ");
    html = upsertMeta(html, "name", "twitter:description", description);
    html = upsertMeta(html, "name", "twitter:image", image);

    const schema = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
      "url": canonical,
      "headline": title,
      "description": description,
      "inLanguage": "bn",
      "articleSection": article.category || "সাধারণ",
      "author": { "@type": "Organization", "name": "মধুপুরের সকল নিউজ", "url": "https://www.madhupurnews.com/" },
      "publisher": { "@type": "Organization", "name": "মধুপুরের সকল নিউজ" },
      "isAccessibleForFree": true,
      ...(published ? { "datePublished": published } : {}),
      ...(image ? { "image": [image] } : {})
    };
    const schemaTag = '<script id="server-news-article-schema" type="application/ld+json">' +
      jsonForHTML(schema) + '</script>';
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "হোম",
          "item": SITE_URL + "/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": title,
          "item": canonical
        }
      ]
    };
    const breadcrumbTag = '<script id="server-breadcrumb-schema" type="application/ld+json">' +
      jsonForHTML(breadcrumbSchema) + '</script>';
    html = html.replace("</head>", schemaTag + "\n" + breadcrumbTag + "\n</head>");

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=300",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return new Response("সংবাদ পেজ তৈরি করতে সমস্যা হয়েছে।", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

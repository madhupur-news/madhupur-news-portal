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

function upsertMeta(documentHTML, attribute, name, content) {
  const escaped = escapeHTML(content);
  const pattern = new RegExp(
    '<meta\\s+' + attribute + '=["\\']' + name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&') + '["\\'][^>]*>',
    'i'
  );
  const tag = '<meta ' + attribute + '="' + escapeHTML(name) + '" content="' + escaped + '">';
  if (pattern.test(documentHTML)) return documentHTML.replace(pattern, tag);
  return documentHTML.replace('</head>', '  ' + tag + '\\n</head>');
}

function jsonForHTML(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function onRequest({ request, env }) {
  const requestUrl = new URL(request.url);
  const slug = requestUrl.searchParams.get("slug");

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
      published ? '<span>📅 প্রকাশ: ' + escapeHTML(new Date(published).toLocaleDateString("bn-BD")) + '</span>' : "",
      '<span>📂 বিভাগ: ' + escapeHTML(article.category || "সাধারণ") + '</span>',
      '</div>',
      image ? '<img class="story-image" src="' + escapeHTML(image) + '" alt="' + escapeHTML(title) + '" fetchpriority="high">' : "",
      excerpt && excerpt !== body ? '<p class="story-excerpt">' + escapeHTML(excerpt) + '</p>' : "",
      body ? '<div class="story-body">' + escapeHTML(body) + '</div>' : ""
    ].join("\\n");

    html = html.replace(
      /<title>[\\s\\S]*?<\\/title>/i,
      "<title>" + escapeHTML(title) + " | মধুপুরের সকল নিউজ</title>"
    );
    html = html.replace(
      /<main\\s+id=["']story["'][^>]*>[\\s\\S]*?<\\/main>/i,
      '<main id="story">' + renderedStory + '</main>'
    );

    const canonicalTag = '<link rel="canonical" href="' + escapeHTML(canonical) + '">';
    if (/<link\\s+rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(/<link\\s+rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else {
      html = html.replace("</head>", canonicalTag + "\\n</head>");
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
      "author": { "@type": "Organization", "name": "মধুপুরের সকল নিউজ" },
      "publisher": { "@type": "Organization", "name": "মধুপুরের সকল নিউজ" },
      "isAccessibleForFree": true,
      ...(published ? { "datePublished": published } : {}),
      ...(image ? { "image": [image] } : {})
    };
    const schemaTag = '<script id="server-news-article-schema" type="application/ld+json">' +
      jsonForHTML(schema) + '</script>';
    html = html.replace("</head>", schemaTag + "\\n</head>");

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

const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const SITE_URL = "https://madhupurnews.com";

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("bn-BD", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

export async function onRequest({ env }) {
  try {
    const endpoint = new URL("/rest/v1/articles", env.SUPABASE_URL || SUPABASE_URL);
    endpoint.searchParams.set("select", "title,slug,category,excerpt,image_url,published_at");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set(
      "or",
      "(category.eq.মধুপুর,title.ilike.*মধুপুর*,excerpt.ilike.*মধুপুর*)"
    );
    endpoint.searchParams.set("order", "published_at.desc");
    endpoint.searchParams.set("limit", "50");

    const key = env.SUPABASE_ANON_KEY || SUPABASE_KEY;
    const response = await fetch(endpoint.toString(), {
      headers: { apikey: key, Authorization: "Bearer " + key }
    });

    if (!response.ok) {
      return new Response("সংবাদ তালিকা সাময়িকভাবে পাওয়া যাচ্ছে না।", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "300" }
      });
    }

    const rows = await response.json();
    const articles = Array.isArray(rows)
      ? rows.filter((item) => item.slug && item.title)
      : [];

    const cards = articles.map((item) => {
      const url = "/article?slug=" + encodeURIComponent(item.slug);
      const image = item.image_url
        ? '<a class="thumb" href="' + url + '"><img src="' +
          escapeHTML(item.image_url) + '" alt="' + escapeHTML(item.title) +
          '" loading="lazy" width="320" height="180"></a>'
        : "";
      const excerpt = item.excerpt
        ? '<p>' + escapeHTML(String(item.excerpt).replace(/<[^>]*>/g, " ").slice(0, 220)) + '</p>'
        : "";
      return '<article class="story">' + image +
        '<div><p class="meta">' + escapeHTML(item.category || "মধুপুর") +
        (item.published_at ? " · " + escapeHTML(formatDate(item.published_at)) : "") +
        '</p><h2><a href="' + url + '">' + escapeHTML(item.title) +
        '</a></h2>' + excerpt +
        '<a class="read" href="' + url + '">বিস্তারিত পড়ুন →</a></div></article>';
    }).join("");

    const list = articles.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: SITE_URL + "/article?slug=" + encodeURIComponent(item.slug),
      name: item.title
    }));

    const structuredData = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "মধুপুরের খবর | মধুপুরের সকল নিউজ",
      description: "মধুপুর, টাঙ্গাইলের সর্বশেষ স্থানীয় সংবাদ, জনদুর্ভোগ, শিক্ষা, কৃষি, রাজনীতি ও এলাকার গুরুত্বপূর্ণ খবর।",
      url: SITE_URL + "/madhupur-news/",
      inLanguage: "bn-BD",
      mainEntity: { "@type": "ItemList", itemListElement: list }
    }).replace(/</g, "\\u003c");

    const content = articles.length
      ? cards
      : '<p class="empty">এই মুহূর্তে মধুপুর বিষয়ে নতুন কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।</p>';

    const html = '<!doctype html><html lang="bn"><head>' +
      '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>মধুপুরের সর্বশেষ খবর ও স্থানীয় সংবাদ | মধুপুরের সকল নিউজ</title>' +
      '<meta name="description" content="মধুপুর, টাঙ্গাইলের সর্বশেষ স্থানীয় খবর, জনদুর্ভোগ, শিক্ষা, কৃষি, রাজনীতি ও গুরুত্বপূর্ণ সংবাদ পড়ুন মধুপুরের সকল নিউজে।">' +
      '<meta name="robots" content="index,follow,max-image-preview:large">' +
      '<link rel="canonical" href="' + SITE_URL + '/madhupur-news/">' +
      '<meta property="og:type" content="website"><meta property="og:site_name" content="মধুপুরের সকল নিউজ">' +
      '<meta property="og:title" content="মধুপুরের সর্বশেষ খবর ও স্থানীয় সংবাদ">' +
      '<meta property="og:description" content="মধুপুর, টাঙ্গাইলের সর্বশেষ স্থানীয় সংবাদ পড়ুন।">' +
      '<meta property="og:url" content="' + SITE_URL + '/madhupur-news/">' +
      '<script type="application/ld+json">' + structuredData + '</script>' +
      '<style>*{box-sizing:border-box}body{margin:0;background:#f4f5f7;color:#242424;font-family:"Noto Sans Bengali",system-ui,sans-serif;line-height:1.8}header{background:#fff;border-bottom:4px solid #b71c1c;padding:18px 15px;text-align:center}header a{color:#a71919;text-decoration:none;font-weight:900;font-size:25px}.wrap{width:min(1000px,calc(100% - 28px));margin:25px auto}.crumb{font-size:14px;color:#666}.crumb a{color:#a71919}h1{font-size:28px;color:#a71919;line-height:1.5;margin:12px 0}.intro{background:#fff;padding:17px 20px;border-radius:10px;margin:18px 0 24px;border-left:4px solid #b71c1c}.story{display:grid;grid-template-columns:220px 1fr;gap:18px;background:#fff;padding:16px;margin:0 0 14px;border-radius:10px;box-shadow:0 2px 10px #0000000b}.thumb img{width:100%;height:145px;object-fit:cover;border-radius:7px;background:#eee}.story h2{font-size:20px;line-height:1.6;margin:4px 0 8px}.story h2 a{color:#222;text-decoration:none}.story p{margin:6px 0;color:#555}.meta{font-size:13px;color:#9b2525!important}.read{color:#a71919;font-weight:800;text-decoration:none}.empty{background:#fff;padding:20px;border-radius:9px}footer{text-align:center;padding:25px;color:#666;font-size:14px}@media(max-width:620px){.story{grid-template-columns:1fr}.thumb img{height:auto;aspect-ratio:16/9}.story h2{font-size:18px}h1{font-size:23px}}</style>' +
      '</head><body><header><a href="/">মধুপুরের সকল নিউজ</a></header>' +
      '<main class="wrap"><p class="crumb"><a href="/">হোম</a> › মধুপুরের খবর</p>' +
      '<h1>মধুপুরের সর্বশেষ খবর ও স্থানীয় সংবাদ</h1>' +
      '<section class="intro"><p>মধুপুর, টাঙ্গাইলের স্থানীয় সংবাদ, ইউনিয়ন ও গ্রামের খবর, জনদুর্ভোগ, শিক্ষা, কৃষি, রাজনীতি, উন্নয়ন এবং জনস্বার্থের প্রতিবেদন পড়ুন। মধুপুরের মানুষের কথা ও এলাকার গুরুত্বপূর্ণ ঘটনা তুলে ধরাই আমাদের লক্ষ্য।</p></section>' +
      '<section aria-label="মধুপুরের প্রকাশিত সংবাদ">' + content + '</section>' +
      '<p><a href="/" style="color:#a71919;font-weight:700">← মূল পাতায় ফিরে যান</a></p></main>' +
      '<footer>© মধুপুরের সকল নিউজ · সত্যের সন্ধানে, মানুষের পাশে · মধুপুর, টাঙ্গাইল</footer></body></html>';

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=300",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return new Response("পেজ তৈরি করতে সমস্যা হয়েছে।", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

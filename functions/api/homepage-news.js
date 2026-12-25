const SUPABASE_URL = "https://kypjlgyoypoqyhhzqjdl.supabase.co";
const SUPABASE_KEY = "sb_publishable_xa4WfcSIGTf0H1X2O0XFzw_DlEol7HH";
const CACHE_SECONDS = 300;

export async function onRequest({ request, env }) {
  if (request.method !== "GET") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET" }
    });
  }

  const requestUrl = new URL(request.url);
  const refresh = requestUrl.searchParams.get("refresh") === "1";
  const cacheKey = new Request(
    new URL("/api/homepage-news", requestUrl.origin).toString(),
    { method: "GET" }
  );

  const cache = caches.default;

  if (!refresh) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("X-Edge-Cache", "HIT");
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers
      });
    }
  }

  try {
    const supabaseUrl = env.SUPABASE_URL || SUPABASE_URL;
    const supabaseKey = env.SUPABASE_ANON_KEY || SUPABASE_KEY;
    const apiUrl = new URL("/rest/v1/articles", supabaseUrl);

    apiUrl.searchParams.set(
      "select",
      "id,title,slug,category,excerpt,image_url,video_url,published_at"
    );
    apiUrl.searchParams.set("status", "eq.published");
    apiUrl.searchParams.set("order", "published_at.desc");

    const result = await fetch(apiUrl.toString(), {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`
      }
    });

    if (!result.ok) {
      return Response.json(
        { error: "সংবাদ লোড করা যায়নি।" },
        { status: 502 }
      );
    }

    const articles = await result.json();
    const response = Response.json(
      { data: Array.isArray(articles) ? articles : [] },
      {
        headers: {
          "Cache-Control": `public, max-age=0, s-maxage=${CACHE_SECONDS}`,
          "CDN-Cache-Control": `public, max-age=${CACHE_SECONDS}`,
          "X-Edge-Cache": "MISS"
        }
      }
    );

    await cache.put(cacheKey, response.clone());
    return response;
  } catch (error) {
    return Response.json(
      { error: "সংবাদ লোড করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

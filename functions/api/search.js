// Cloudflare Pages Function: поиск вещи по вырезанному фото через Google Lens в Apify.
// Ключ Apify живёт только в секрете APIFY_TOKEN проекта Cloudflare. В репозитории и на странице его нет.
const ACTOR = "johnvc~google-lens-api";
const json = (data, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  if (!env.APIFY_TOKEN) return json({ error: "no_token" }, 503);

  // Принимаем запросы только со своей же страницы.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "forbidden" }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_json" }, 400);
  }
  const image = typeof body?.image === "string" ? body.image : "";
  if (image.length < 1000 || image.length > 900000 || !/^[A-Za-z0-9+/=]+$/.test(image)) return json({ error: "bad_image" }, 400);

  const url =
    `https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items` +
    "?timeout=60&maxTotalChargeUsd=0.05&clean=true&limit=50&fields=position,title,source,url,thumbnail,price,currency";
  let r;
  try {
    r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.APIFY_TOKEN}` },
      body: JSON.stringify({ image_base64: [image], search_type: "visual_matches", max_results: 50, country: "us", language: "en" }),
    });
  } catch {
    return json({ error: "search_unreachable" }, 502);
  }
  if (!r.ok) return json({ error: "search_failed", status: r.status }, 502);

  const rows = await r.json().catch(() => []);
  const items = (Array.isArray(rows) ? rows : [])
    .filter((i) => i && typeof i.title === "string" && typeof i.url === "string" && i.url.startsWith("https://"))
    .map((i) => ({ title: i.title, source: i.source || "", url: i.url, thumbnail: i.thumbnail || null, price: i.price ?? null, currency: i.currency ?? null }));
  return json({ items });
}

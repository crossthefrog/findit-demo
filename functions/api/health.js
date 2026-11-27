// Cloudflare Pages Function. Страница спрашивает её при запуске: есть ли сервер поиска и задан ли ключ.
export const onRequestGet = ({ env }) => Response.json({ ok: Boolean(env.APIFY_TOKEN) });

// API の接続先。ローカル開発時は wrangler dev（8787番）に向ける
// 本番は独自ドメイン（LINEログインのCookieを同じサイト内で扱うため）。届かないときは従来の接続先を使う
window.GTHL_API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? 'http://localhost:8787'
  : 'https://life-api.115en.com';
window.GTHL_API_FALLBACK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : 'https://gthl-api.animalb001.workers.dev';
window.GTHL_CONSENT = '2026-11-v1';

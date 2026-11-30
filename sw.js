/* 好食光 - 语言包解码 Service Worker
 * 仓库里语言包以 base64 文本存放（git 接口限制），
 * 此 SW 拦截 OCR 引擎对 *.traineddata.gz 的请求，现场解码返回真实 gzip 数据。 */
const LANG_B64 = {
  "chi_sim.traineddata.gz": "vendor/lang/chi_sim.traineddata.b64.txt",
  "eng.traineddata.gz": "vendor/lang/eng.traineddata.b64.txt"
};
const CACHE = "hsg-lang-v1";

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(Object.values(LANG_B64)))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});

function b64ToBytes(b64) {
  const bin = atob(b64.replace(/\s+/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

self.addEventListener("fetch", e => {
  const path = decodeURIComponent(new URL(e.request.url).pathname);
  const key = Object.keys(LANG_B64).find(k => path.endsWith("/" + k) || path === "/vendor/lang/" + k);
  if (!key) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let b64Resp = await cache.match(LANG_B64[key]);
    if (!b64Resp) {
      const resp = await fetch(LANG_B64[key], { cache: "force-cache" });
      if (resp.ok) { await cache.put(LANG_B64[key], resp.clone()); b64Resp = resp; }
      else throw new Error("lang b64 fetch fail " + resp.status);
    }
    const txt = await b64Resp.text();
    return new Response(b64ToBytes(txt), {
      headers: { "Content-Type": "application/octet-stream" }
    });
  })());
});

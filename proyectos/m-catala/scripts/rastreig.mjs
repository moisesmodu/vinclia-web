// Rastreig SEO: totes les URL del sitemap (títol, descripció, canònica, hreflang, H1, JSON-LD), enllaços interns i externs.
//   BASE=http://localhost:3000 node scripts/rastreig.mjs
const B = process.env.BASE ?? "http://localhost:3000"; const des = (s) => s.replace(/&#x27;/g, "'").replace(/&amp;/g, "&"); const xml = await (await fetch(B + '/sitemap.xml')).text(); const urls = [...xml.matchAll(/<loc>([^<]+)/g)].map(m => new URL(m[1]).pathname);
const seen = new Map(), tit = new Map(), desc = new Map(), links = new Map(), ext = new Set(); let bad = 0; const say = (...a) => { bad++; console.log(...a); };
const get = async (p) => { const r = await fetch(B + p, { redirect: 'manual' }); return [r.status, await r.text()]; };
const run = async (l, f, n = 12) => { const q = [...l]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
await run(urls, async (p) => { const [s, h] = await get(p); seen.set(p, s); if (s !== 200) say(s, p); const T = h.match(/<title>([^<]*)/)?.[1] ?? "", D = h.match(/name="description" content="([^"]*)/)?.[1] ?? '';
  if (!T || tit.has(T)) say('titulo', p, T, tit.get(T)); tit.set(T, p); if (!D || desc.has(D)) say('desc', p, desc.get(D)); desc.set(D, p); if (des(T).length > 75) say('largo', des(T).length, p, T); if (des(D).length > 165) say('desc larga', des(D).length, p);
  const c = h.match(/rel="canonical" href="([^"]*)/)?.[1]; if (!c || new URL(c).pathname !== p) say('canonical', p, c); if (!/hrefLang="es"/i.test(h)) say('hreflang', p); if ((h.match(/<h1/g) ?? []).length !== 1) say('h1', p, (h.match(/<h1/g) ?? []).length); if (/noindex/.test(h.split('</head>')[0])) say('noindex en sitemap', p);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { say('jsonld', p); }
  for (const m of h.matchAll(/href="([^"#]+)/g)) { const u = m[1].replace(/&amp;/g, '&'); if (u.startsWith('/') && !u.startsWith('/_next')) { const q = u.split('?')[0]; if (!links.has(q)) links.set(q, p); } else if (/^https?:/.test(u)) ext.add(u); } });
await run([...links.keys()].filter(l => !seen.has(l)), async (p) => { const [s] = await get(p); if (s >= 400 || s === 0) say('enlace', s, p, 'desde', links.get(p)); });
const E = [...ext].filter(u => !/localhost|vinclia\.tech\/(ca|es)/.test(u)); const O = [...new Set(E.map(u => u.split('?')[0]))];
await run(O, async (u) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { 'user-agent': 'Mozilla/5.0' } }); if (r.status >= 400) say('externo', r.status, u); } catch (e) { say('externo', e.name, u); } }, 16);
console.log(urls.length, 'paginas', links.size, 'internos', O.length, 'externos', bad, 'avisos');
process.exit(bad ? 1 : 0);

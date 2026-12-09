# Testid ja kontrollid ning nende tulemused

Viimati käivitatud: **9. detsember 2026**, haru `backend-maik`, Windows 11, Node 22.
Käsud käivita kaustas `kosmeetika-app/`.

## Kokkuvõte

| Kontroll | Käsk | Tulemus |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 viga |
| ESLint (tüübiteadlik, backend) | `npm run lint:backend` | ✅ 0 viga, 0 hoiatust |
| Unit- ja API testid (Vitest) | `npm test` | ✅ **336 / 336** läbitud, 18 faili, ~1,4 s |
| Testide katvus | `npm run test:coverage` | ✅ read **98,8%**, laused 96,6%, funktsioonid 99,4%, harud 90,3% (piir: 90/90/90/85) |
| RLS ja ülempiiride testid päris PostgreSQL 17-s | `npm run test:db` | ✅ **25 kontrolli** (GitHub Actions, iga push ja PR) |
| Tootmis-build | `npm run build` | ✅ õnnestub |
| Sõltuvuste turvaaugud | `npm audit` | ✅ **0 haavatavust** (enne parandust: 4, sh 1 kriitiline ja 1 kõrge); CI-s eraldi töö + Dependabot |
| API kirjeldus vastab koodile | `tests/openapi.test.ts` | ✅ kõik 8 otspunkti ja meetodid kirjeldatud |
| CI (GitHub Actions) | `.github/workflows/backend.yml` | ✅ viimased `main` käivitused rohelised (typecheck, lint, testid, RLS, build) |

Kõik korraga: `npm run check` (typecheck + lint + testid koos katvusega).

## Mida testid kontrollivad

| Testifail | Mida kontrollib |
| --- | --- |
| `validation.test.ts` | nime puhastamine (tühikud, NBSP, NFC), tühi / liiga pikk nimi, juhtmärgid, UUID |
| `sort.test.ts` | „vaja juurde“ eespool; eesti tähestik (õ, ä, ö, ü); „Toode 2“ enne „Toode 10“ |
| `stores.test.ts`, `products.test.ts` | andmefunktsioonid: päringud, filtrid, 404, andmebaasi vigade teisendamine |
| `actions.test.ts` | Server Actions: sisselogimise kontroll, vahemälu värskendamine |
| `api.test.ts` | kõik HTTP otspunktid: staatused, vastuse kuju, CSRF, JSON nõue, 2 KB piir, 401/403/404 |
| `rate-limit.test.ts` | **uus:** päringupiiraja (60/min kasutaja kohta → 429 + `Retry-After`), lugemist ei piirata, mälu piir; `/api/health` |
| `auth.test.ts`, `auth-actions.test.ts`, `callback.test.ts` | e-post/parool, veateated, open redirect kaitse e-posti kinnituse lingis |
| `middleware.test.ts`, `update-session.test.ts` | anonüümse kasutaja loomine, robotite eristamine, Auth katkestuste käsitlemine |
| `env.test.ts`, `supabase-clients.test.ts` | keskkonnamuutujad, `sb_secret_` võtme tõrjumine, https nõue |
| `errors.test.ts`, `network-errors.test.ts` | vead ei avalda SQL-i detaile; võrguvead → arusaadav teade; ülempiiri teade |
| `demo-seed.test.ts` | demo andmed: vaikimisi väljas (404), korduval käivitamisel ei dubleeri, CSRF ja 401 |
| `openapi.test.ts` | `openapi.json` ja koodis olevad marsruudid/meetodid ühtivad; igal marsruudil on `app/` fail |

### RLS testid (`backend/supabase/tests/10_rls.test.sql`)

Käivitatakse päris PostgreSQL-is Supabase'i `auth.uid()` asendusega:

- `user_id` täidetakse automaatselt; A näeb oma poodi ja toodet
- B ei näe A poodi ega toodet, ei saa neid ümber nimetada, märget muuta ega kustutada
- B ei saa lisada toodet A poodi, luua poodi A nimele, tõsta toodet A poodi ega vahetada poe omanikku
- tühja ja liiga pikka nime ei saa ka otse andmebaasi lisada
- anonüümne (sisselogimata) roll ei saa tabeleid lugeda ega neisse kirjutada
- poe kustutamine kustutab selle tooted; teise kasutaja pood jääb alles

### Ülempiiride testid (`backend/supabase/tests/20_limits.test.sql`)

- 200 poodi õnnestub, 201. annab vea 54000; 500 toodet poes õnnestub, 501. mitte
- piir on poe kohta; pärast kustutamist saab uue lisada; piirangufunktsiooni ei saa otse kutsuda

## Käsitsi kontrollid (demo eel)

```bash
npm run dev
curl -s http://localhost:3000/api/health
# {"status":"ok","checks":{"supabaseConfig":"ok"},"time":"..."}
```

| Kontroll | Oodatav tulemus |
| --- | --- |
| Ava `http://localhost:3000`, lisa pood ja toode | pood ja toode ilmuvad; leht uuesti laadides on alles |
| Märgi toode „vaja juurde“ | toode liigub nimekirja algusesse |
| Ava sama aadress inkognito aknas | nimekiri on tühi (teine anonüümne kasutaja, RLS) |
| `curl -X POST localhost:3000/api/stores -H "Content-Type: application/json" -d '{"name":"x"}'` (ilma küpsiseta) | `401 UNAUTHORIZED` |
| POST teiselt saidilt (`-H "Origin: https://evil.example"`) | `403 FORBIDDEN` |
| Supabase'i muutujad puuduvad | `/api/health` → `503 degraded`, võtmeid vastuses pole |

## Leitud ja parandatud (tõendid parendusest)

| Leid | Parandus | Kontroll |
| --- | --- | --- |
| `npm audit`: 4 haavatavust (postcss XSS/failide lugemine, cross-spawn käsusüst Windowsis jt) | postcss `overrides` → 8.5.34 ja `npm audit fix`; Next.js 16 pole selleks vaja | `npm audit` → 0; `npm run build` ✅ |
| Anonüümne kasutaja luuakse automaatselt → skript võiks andmebaasi täita | muudatuste päringupiirang 60/min kasutaja kohta (API + Server Actions), vastus `429` + `Retry-After` | `rate-limit.test.ts` (13 testi) |
| Demol polnud kiiret viisi kontrollida, kas server ja Supabase'i seadistus on korras | `GET /api/health` (ei puuduta andmebaasi, ei avalda võtmeid) | `rate-limit.test.ts` |
| Supabase'i API-t otse kutsudes polnud kogumahul piiri | `03_limits.sql`: kuni 200 poodi kasutaja ja 500 toodet poe kohta | `20_limits.test.sql` (7 kontrolli, CI) |
| Live-demo algaks tühja nimekirjaga | `POST /api/dev/seed` (ainult `ENABLE_DEMO_SEED=true`) | `demo-seed.test.ts` (13 testi) |
| API leping oli ainult tabelina | `openapi.json` + test, mis ei lase sel koodist lahku minna | `openapi.test.ts` |
| README seadistusjuhend viitas valele failile (`.env.local` juurkaustas) | README: õige kaust, `.env.example`, mock-režiim, health-kontroll, testid | käsitsi läbi käidud |

# Arhitektuur: kuidas frontend, backend ja andmebaas ühenduvad

See fail on esitluse slaidi „Kuidas frontend, backend ja andmebaas ühenduvad“ jaoks.
Kõik osad on **üks Next.js rakendus** (`kosmeetika-app/`): frontend ja backend
jooksevad samas serveris, andmebaas on Supabase'i pilves.

## Üldpilt

```mermaid
flowchart LR
  subgraph Brauser["📱 Brauser (telefon / arvuti)"]
    UI["React komponendid<br/>frontend/components"]
    API_CLIENT["frontend/lib/api-http.ts<br/>fetch('/api/...')"]
    UI --> API_CLIENT
  end

  subgraph Next["⚙️ Next.js server (backend/)"]
    MW["middleware.ts<br/>sessioon + anonüümne kasutaja"]
    ROUTES["app/api/**/route.ts<br/>HTTP API (JSON)"]
    GUARD["CSRF + JSON + 2 KB piir<br/>päringupiirang 60/min"]
    DATA["lib/data/*<br/>Zod valideerimine, päringud,<br/>eesti tähestiku sorteerimine"]
    CLIENT["lib/supabase/server.ts<br/>@supabase/ssr klient"]
    ROUTES --> GUARD --> DATA --> CLIENT
  end

  subgraph Supabase["🗄️ Supabase"]
    AUTH["Auth<br/>(JWT, anonüümsed kasutajad)"]
    PG[("PostgreSQL<br/>stores, products<br/>+ RLS reeglid")]
  end

  API_CLIENT -- "HTTPS + sessiooniküpsis" --> MW --> ROUTES
  CLIENT -- "PostgREST päring + kasutaja JWT" --> PG
  MW -. "signInAnonymously / getClaims" .-> AUTH
  PG -. "auth.uid() = user_id" .-> AUTH
```

Lihtsustatud (slaidile):

```
Brauser ──fetch /api/stores──▶ Next.js API ──Supabase klient + JWT──▶ PostgreSQL (RLS)
  ▲                              │ valideerib, sorteerib,                  │ näitab ainult
  └──────── JSON ◀───────────────┘ teisendab vead eesti keelde ◀───────────┘ kasutaja oma ridu
```

## Kihid

| Kiht | Kaust | Vastutab |
| --- | --- | --- |
| Frontend | `frontend/` (Markus) | vaated, vormid; kutsub `fetch('/api/...')` või mock-andmeid |
| HTTP API | `backend/app/api/` | REST otspunktid, CSRF-kontroll, JSON, HTTP staatused |
| Server Actions | `backend/lib/actions/` | sama loogika ilma HTTP-ta (`"use server"`) |
| Andmeloogika | `backend/lib/data/` | Zod valideerimine, Supabase'i päringud, veateated, sorteerimine |
| Supabase klient | `backend/lib/supabase/` | küpsistega sessioon, JWT kontroll (`getClaims`) |
| Andmebaas | Supabase PostgreSQL | tabelid, piirangud, **RLS** (iga kasutaja näeb ainult oma ridu) |

`app/` kaustas on ainult õhukesed failid, mis ekspordivad koodi `frontend/` või
`backend/` kaustast (Next.js nõuab marsruute `app/` all).

## Näide: kasutaja märgib toote „vaja juurde“

```mermaid
sequenceDiagram
  participant B as Brauser
  participant M as middleware.ts
  participant A as PATCH /api/products/:id
  participant D as lib/data/products.ts
  participant S as Supabase (Postgres + RLS)

  B->>M: PATCH /api/products/123 {"needed": true} + küpsis
  M->>M: värskendab sessiooni (getClaims)
  M->>A: edasi
  A->>A: Origin/Sec-Fetch-Site kontroll, JSON, ≤ 2 KB
  A->>A: kasutaja sisse logitud? päringupiirang (60/min)
  A->>D: updateProductFields(id, {isNeeded: true})
  D->>D: Zod: id on UUID, needed on boolean
  D->>S: UPDATE products SET is_needed = true WHERE id = 123
  S->>S: RLS: kas toote pood kuulub auth.uid()-le?
  S-->>D: uuendatud rida (või 0 rida → 404)
  D-->>A: { ok: true, data }
  A-->>B: 200 {"id": "...", "name": "...", "needed": true}
```

Frontend sorteerib nimekirja uuesti ja märgitud toode liigub üles.

## Kuidas kasutaja tekib (ilma registreerimiseta)

1. Esimesel lehe avamisel loob `middleware.ts` Supabase'is **anonüümse kasutaja**
   ja salvestab sessiooni küpsisesse (robotid ja lingi eelvaated kasutajat ei loo).
2. Iga järgmine päring saadab küpsise kaasa; backend kontrollib JWT allkirja (`getClaims()`).
3. Andmebaas lisab uuele poele `user_id = auth.uid()` ja RLS lubab lugeda/muuta
   ainult neid poode, kus `user_id` on sama; tooteid ainult nende poodide all.
4. Valmis on ka konto sidumine e-postiga (`upgradeAnonymousUser`), et sama nimekiri
   oleks kättesaadav mitmest seadmest; kasutajaliides selleks puudub (vt `docs/NOUDED.md`).

## Andmemudel

```mermaid
erDiagram
  AUTH_USERS ||--o{ STORES : "omab (user_id)"
  STORES ||--o{ PRODUCTS : "sisaldab (ON DELETE CASCADE)"
  STORES {
    uuid id PK
    text name "1–100 märki"
    uuid user_id FK
    timestamptz created_at
  }
  PRODUCTS {
    uuid id PK
    uuid store_id FK
    text name "1–100 märki"
    boolean is_needed "vaikimisi false"
    timestamptz created_at
  }
```

## Turvalisus kihtidena (slaidile „miks see on turvaline“)

| Kiht | Kaitse |
| --- | --- |
| Brauser → server | HTTPS + HSTS, turvapäised (`X-Frame-Options`, `nosniff` jt), sessioon küpsises |
| API | CSRF (Origin + Sec-Fetch-Site), ainult JSON, keha ≤ 2 KB, **60 muudatust/min kasutaja kohta (429)** |
| Andmeloogika | Zod valideerimine (UUID, nimi 1–100 märki, juhtmärgid keelatud), SQL-i detaile kasutajale ei näidata |
| Autentimine | `getClaims()` kontrollib JWT allkirja; `getSession()` serveris ei usaldata |
| Andmebaas | RLS: ainult oma read; anon-roll tabelitele ligi ei pääse; samad nimepiirangud ka SQL-is |
| Sõltuvused | `npm audit`: 0 haavatavust; CI käivitab iga PR-i peal testid ja build'i |

## Kõnepunktid (backend, ~1 minut)

1. „Frontend ei räägi andmebaasiga otse: kõik käib läbi meie Next.js API (`/api/...`).“
2. „Backend valideerib sisendi, kontrollib sessiooni ja saadab päringu Supabase'i
   koos kasutaja JWT-ga. Andmebaasi RLS reeglid tagavad, et igaüks näeb ainult oma poode.“
3. „Registreerimist pole vaja: iga seade saab automaatselt anonüümse kasutaja.“
4. „Kvaliteet: 336 automaattesti, RLS testid päris Postgres'is ja GitHub Actions iga PR-i peal.“

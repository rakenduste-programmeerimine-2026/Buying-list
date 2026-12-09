# Kosmeetika märkmik 🛍️
 
Lihtne veebirakendus kosmeetikavahendite ostunimekirja pidamiseks.
 
Rakendus on mõeldud kosmeetikule (FIE), kes ostab töövahendeid mitmest poest ja tootjalt. Rakenduses saab pidada ülevaadet, **millisest poest milliseid tooteid ostetakse** ja **mida on parasjagu juurde vaja**.

## Probleem, ulatus ja edukriteerium

**Kasutaja:** kosmeetik (FIE), kes ostab töövahendeid ja tooteid mitmest poest ja tootjalt.

**Probleem:** ostud on hajutatud mitme poe vahel. Paberil või telefoni märkmetes
olev nimekiri ei ütle poes seistes kiiresti, **mida just sellest poest** on vaja,
ja asjad ununevad ostmata.

**Ulatus (MVP):**

- poodide/tootjate lisamine, vaatamine ja kustutamine;
- iga poe tooted, „vaja juurde“ märge, märgitud tooted nimekirja alguses;
- kõigi märgete eemaldamine korraga pärast ostlemist;
- iga seade saab automaatselt oma privaatse nimekirja (anonüümne kasutaja, ilma registreerimiseta);
- töötab mobiilis.

**Väljaspool ulatust:** hinnad ja kogused, mitme kasutaja ühine nimekiri,
sisselogimise vorm (backend on olemas, kasutajaliides puudub), poe asukohad.

**Edukriteerium:** kosmeetik avab poes telefonis rakenduse ja näeb selle poe
„vaja juurde“ tooteid nimekirja alguses ühe puudutusega poe nimel; märge salvestub
kohe ja on alles ka järgmisel avamisel ning keegi teine tema nimekirja ei näe.

## Dokumentatsioon

| Fail | Sisu |
| --- | --- |
| [`backend/docs/BACKEND.md`](kosmeetika-app/backend/docs/BACKEND.md) | backendi seadistus, funktsioonid, HTTP API, turvalisus |
| [`backend/docs/ARHITEKTUUR.md`](kosmeetika-app/backend/docs/ARHITEKTUUR.md) | kuidas frontend, backend ja andmebaas ühenduvad (esitluse jaoks) |
| [`backend/docs/KONTROLLID.md`](kosmeetika-app/backend/docs/KONTROLLID.md) | testid ja kontrollid ning nende tulemused |
| [`docs/NOUDED.md`](docs/NOUDED.md) | tehtud ja tegemata nõuded, panus, parendused ja järgmised sammud |
 
 
## Funktsionaalsus
 
- **Poed / tootjad**: kasutaja saab lisada poe või tootja nime.
- **Tooted**: iga poe alla saab lisada tooteid, mida sealt ostetakse.
- **„Vaja juurde“ märge**: iga toote kõrval on lahter (checkbox), millega saab märkida, et toodet on vaja juurde osta.
- **Sorteerimine**: „vaja juurde“ märgitud tooted kuvatakse nimekirja **alguses**, ülejäänud nende järel.
### Kasutajavoog
 
1. Avalehel on poodide loetelu ja võimalus uus pood lisada.
2. Poe nimel klikkides avaneb selle poe toodete nimekiri.
3. Poe lehel saab lisada uusi tooteid ja märkida, milliseid on vaja juurde.
## Tehnoloogiad
 
| Osa | Tehnoloogia |
| --- | --- |
| Raamistik | [Next.js](https://nextjs.org/) (App Router) |
| Keel | [TypeScript](https://www.typescriptlang.org/) |
| Andmebaas | [Supabase](https://supabase.com/) (PostgreSQL) |
| Supabase klient | `@supabase/supabase-js`, `@supabase/ssr` |
 
 
## Andmemudel
 
### `stores` – poed / tootjad
 
| Väli | Tüüp | Kirjeldus |
| --- | --- | --- |
| `id` | `uuid` (PK) | Unikaalne ID |
| `name` | `text` | Poe või tootja nimi |
| `created_at` | `timestamptz` | Loomise aeg |
 
### `products` – tooted
 
| Väli | Tüüp | Kirjeldus |
| --- | --- | --- |
| `id` | `uuid` (PK) | Unikaalne ID |
| `store_id` | `uuid` (FK → `stores.id`) | Pood, kust toodet ostetakse |
| `name` | `text` | Toote nimi |
| `is_needed` | `boolean` (vaikimisi `false`) | Kas toodet on vaja juurde |
| `created_at` | `timestamptz` | Loomise aeg |
 
Seos: **üks pood → mitu toodet**. Poe kustutamisel kustuvad ka selle tooted (`ON DELETE CASCADE`).
 
 
## Projekti käivitamine
 
### 1. Klooni repo
 
```bash
git clone <repo-url>
cd Buying-list/kosmeetika-app
```
 
### 2. Paigalda sõltuvused

Vaja on Node.js 20.9+ (CI kasutab Node 22). Käsud käivita kaustas `kosmeetika-app/`.

```bash
npm install
```

### 3. Keskkonnamuutujad

Näidisfail ilma saladusteta on [`kosmeetika-app/.env.example`](kosmeetika-app/.env.example):

```bash
cp .env.example .env.development.local
```

Täida `NEXT_PUBLIC_SUPABASE_URL` ja `NEXT_PUBLIC_SUPABASE_ANON_KEY` (või
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Väärtused leiad Supabase'i projektist:
**Project Settings → API Keys**. Kasuta ainult avalikku anon/publishable võtit.

- `NEXT_PUBLIC_USE_MOCK=false` → frontend kasutab päris backendi (`/api`).
- `NEXT_PUBLIC_USE_MOCK=true` → andmed ainult brauseri localStorage'is, Supabase'i pole vaja
  (gitis olev `.env.local` teeb vaikimisi nii).

Supabase'i poole seadistus (anonüümne sisselogimine, RLS SQL) on kirjas failis
[`backend/docs/BACKEND.md`](kosmeetika-app/backend/docs/BACKEND.md#2-supabasei-seaded-teeb-supabasei-poole-inimene).

> 🔒 `.env*.local` failid on `.gitignore`'is: päris võtmed GitHubi ei lähe.

### 4. Käivita arendusserver
 
```bash
npm run dev
```
 
Rakendus avaneb aadressil [http://localhost:3000](http://localhost:3000).

Kontroll, et server töötab ja Supabase on seadistatud:

```bash
curl http://localhost:3000/api/health
# {"status":"ok","checks":{"supabaseConfig":"ok"},...}
```

### 5. Testid

```bash
npm run check     # TypeScript + ESLint + 303 testi koos katvusega
npm run test:db   # RLS testid (vajab lokaalset PostgreSQL-i, CI-s käib automaatselt)
```

Tulemused: [`backend/docs/KONTROLLID.md`](kosmeetika-app/backend/docs/KONTROLLID.md).
 
 
## Kaustade struktuur
 
Üks Next.js rakendus (`kosmeetika-app/`), kus frontend ja backend on eraldi kaustades:

```
kosmeetika-app/
├── frontend/                    # FRONTEND (Markus)
│   ├── app/
│   │   ├── layout.tsx, globals.css
│   │   ├── page.tsx             # Avaleht: poodide loetelu + uue poe lisamine
│   │   └── stores/[id]/page.tsx # Poe leht: toodete nimekiri
│   ├── components/              # StoreListView, StoreView
│   └── lib/                     # api.ts (mock või HTTP), api-http.ts, api-mock.ts, format.ts, types.ts
├── backend/                     # BACKEND (Maik)
│   ├── app/api/                 # HTTP API: /api/stores, /api/products …
│   ├── app/auth/callback/       # e-posti kinnituse tagasisuunamine
│   ├── lib/supabase/            # Supabase'i kliendid + sessiooni middleware
│   ├── lib/actions/             # Server Actions
│   ├── lib/data/                # andmeloogika, valideerimine, sorteerimine
│   ├── lib/http/                # API abifunktsioonid
│   ├── types/database.ts        # andmebaasi tüübid
│   ├── supabase/sql/            # RLS ja piirangute SQL (käivita Supabase'is)
│   ├── tests/                   # Vitest testid
│   └── docs/BACKEND.md
├── app/                         # ainult õhukesed failid, mis suunavad frontend/ või backend/ koodi juurde
└── middleware.ts                # Supabase'i sessioon (kood: backend/lib/supabase/middleware.ts)
```

Next.js nõuab, et marsruudid oleksid `app/` kaustas, seega `app/` failid ainult
ekspordivad koodi `frontend/` või `backend/` kaustast. Importides lahendatakse `@/…`
järjekorras `./`, `./frontend/`, `./backend/` (vt `tsconfig.json` → `paths`), nii et
näiteks `@/components/StoreView` leiab faili `frontend/components/StoreView.tsx`.
 
 
## Tööjaotus
 
Projekti teeb **kolm arendajat**: Supabase'i osa on valmis, edasi jagunevad ülesanded backendi ja frontendi vahel.
 
### Supabase (tehtud)
 
- [x] Supabase'i projekt loodud
- [x] Tabelid `stores` ja `products` loodud
- [x] Seosed tabelite vahel
### Backend developer
 
Backendi ülesanne on ühendada Next.js rakendus Supabase'iga ja pakkuda frontendile valmis funktsioonid andmetega töötamiseks.
 
#### Ülesanded
 
- [x] **Supabase'i kliendi seadistamine**
  - `lib/supabase/client.ts` – brauseri klient
  - `lib/supabase/server.ts` – serveri klient (`@supabase/ssr`)
- [x] **TypeScripti tüübid**
  - Genereeri tüübid Supabase'i skeemist:
```bash
npx supabase gen types typescript --project-id <projekti-id> > backend/types/database.ts
```
- [x] **Poodide funktsioonid** (`lib/actions/stores.ts`)
  - `getStores()` – kõigi poodide loetelu (tähestiku järjekorras)
  - `getStoreById(id)` – ühe poe andmed
  - `createStore(name)` – uue poe lisamine
  - *(valikuline)* `updateStore(id, name)`, `deleteStore(id)`
- [x] **Toodete funktsioonid** (`lib/actions/products.ts`)
  - `getProductsByStore(storeId)` – poe tooted, sorteeritud nii, et `is_needed = true` tooted on **eespool**
  - `createProduct(storeId, name)` – uue toote lisamine
  - `toggleProductNeeded(id, isNeeded)` – „vaja juurde“ märke muutmine
  - *(valikuline)* `updateProduct(id, name)`, `deleteProduct(id)`
- [x] **Valideerimine**
  - Tühja nimega poodi ega toodet ei saa lisada
  - Nimedest eemaldatakse algus- ja lõputühikud
- [x] **Veahaldus**
  - Funktsioonid tagastavad selge veateate, mida frontend saab kasutajale näidata
- [ ] **Turvalisus**
  - Kontrolli koos Supabase'i poolega, et Row Level Security (RLS) reeglid on paigas
  - RLS SQL on valmis ja testitud (`kosmeetika-app/backend/supabase/sql/`), tuleb käivitada Supabase'is

> ✅ Backend on valmis: kood kaustas `kosmeetika-app/backend/` (`lib/supabase`, `lib/actions`, `lib/data`, `app/api`, `types/database.ts`).
> Seadistus, funktsioonide ja API kirjeldus ning turvalisus: [`kosmeetika-app/backend/docs/BACKEND.md`](kosmeetika-app/backend/docs/BACKEND.md).

#### Sorteerimise näide
 
```ts
const { data, error } = await supabase
  .from('products')
  .select('*')
  .eq('store_id', storeId)
  .order('is_needed', { ascending: false })
  .order('name', { ascending: true });
```
 
 
### Frontend developer
 
Frontendi ülesanne on teha **minimalistlik ja lihtsasti kasutatav** kasutajaliides. Kindlaid disaininõudeid ei ole, kuid allolevad vaated ja funktsioonid peavad olemas olema.
 
#### Avaleht (`/`)
 
- [ ] Poodide / tootjate **loetelu**
- [ ] Iga pood on klikitav ja viib poe lehele (`/stores/[id]`)
- [ ] **Uue poe lisamise** vorm (nimeväli + nupp „Lisa“)
- [ ] Tühja loetelu korral sõnum, nt „Poode pole veel lisatud“
#### Poe leht (`/stores/[id]`)
 
- [ ] Poe nimi pealkirjana
- [ ] Tagasi-link avalehele
- [ ] Selle poe **toodete nimekiri**
- [ ] Iga toote kõrval **checkbox** „vaja juurde“
- [ ] „Vaja juurde“ märgitud tooted on **nimekirja alguses** ja visuaalselt eristatud (nt paksus kirjas või värviga)
- [ ] Märke muutmisel uueneb nimekirja järjekord kohe
- [ ] **Uue toote lisamise** vorm (nimeväli + nupp „Lisa“)
- [ ] Tühja nimekirja korral sõnum, nt „Selles poes pole veel tooteid“
#### Üldine
 
- [ ] Kujundus on lihtne, selge ja töötab hästi ka **mobiilis** (kosmeetik kasutab seda tõenäoliselt poes telefonist)
- [ ] Laadimise ja vea olekud on kasutajale nähtavad
- [ ] Vormi saab saata ka **Enter**-klahviga
- [ ] *(valikuline)* poe ja toote muutmine / kustutamine
 

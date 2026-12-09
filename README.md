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
- **Kustutamine**: toote saab eemaldada ja poe kustutada (kinnitusega; poe kustutamisel kustuvad ka selle tooted).
- **„Võta kõik märked maha“**: eemaldab poe kõigilt toodetelt „vaja juurde“ märke korraga.
- **Ülevaade avalehel**: iga poe juures on näha toodete arv ja mitu neist on vaja osta.
- **Privaatne nimekiri ilma sisselogimiseta**: igale seadmele luuakse automaatselt anonüümne kasutaja, nii et igaüks näeb ainult oma poode ja tooteid.
### Kasutajavoog
 
1. Avalehel on poodide loetelu ja võimalus uus pood lisada.
2. Poe nimel klikkides avaneb selle poe toodete nimekiri.
3. Poe lehel saab lisada uusi tooteid ja märkida, milliseid on vaja juurde.
## Tehnoloogiad
 
| Osa | Tehnoloogia |
| --- | --- |
| Raamistik | [Next.js](https://nextjs.org/) 15 (App Router) + React 19 |
| Keel | [TypeScript](https://www.typescriptlang.org/) |
| Andmebaas | [Supabase](https://supabase.com/) (PostgreSQL, Auth, Row Level Security) |
| Supabase klient | `@supabase/supabase-js`, `@supabase/ssr` |
| Valideerimine | [Zod](https://zod.dev/) |
| Testid | [Vitest](https://vitest.dev/) |
 
 
## Andmemudel
 
### `stores` – poed / tootjad
 
| Väli | Tüüp | Kirjeldus |
| --- | --- | --- |
| `id` | `uuid` (PK) | Unikaalne ID |
| `name` | `text` | Poe või tootja nimi (1–100 märki, ei tohi olla tühi) |
| `created_at` | `timestamptz` | Loomise aeg |
| `user_id` | `uuid` (FK → `auth.users.id`) | Poe omanik; täidetakse automaatselt (`default auth.uid()`) |
 
### `products` – tooted
 
| Väli | Tüüp | Kirjeldus |
| --- | --- | --- |
| `id` | `uuid` (PK) | Unikaalne ID |
| `store_id` | `uuid` (FK → `stores.id`) | Pood, kust toodet ostetakse |
| `name` | `text` | Toote nimi (1–100 märki, ei tohi olla tühi) |
| `is_needed` | `boolean` (`not null`, vaikimisi `false`) | Kas toodet on vaja juurde |
| `created_at` | `timestamptz` | Loomise aeg |
 
Seos: **üks pood → mitu toodet**. Poe kustutamisel kustuvad ka selle tooted (`ON DELETE CASCADE`).
 
**Row Level Security**: mõlemal tabelil on RLS sees. Iga kasutaja näeb ja muudab ainult oma poode ning nende tooteid; sisselogimata (`anon`) roll ei pääse tabelitele ligi.
 
 
## Projekti käivitamine
 
Vaja on [Node.js](https://nodejs.org/) versiooni **20.9** või uuemat.
 
### 1. Klooni repo
 
```bash
git clone https://github.com/rakenduste-programmeerimine-2026/Buying-list.git
cd Buying-list/kosmeetika-app
```
 
### 2. Paigalda sõltuvused

Vaja on Node.js 20.9+ (CI kasutab Node 22). Käsud käivita kaustas `kosmeetika-app/`.

```bash
npm install
```

### 3. Keskkonnamuutujad
 
Kopeeri kaustas `kosmeetika-app/` fail `.env.example` nimega `.env.development.local` ja täida väärtused:
 
```env
NEXT_PUBLIC_SUPABASE_URL=https://<projekti-id>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
 
Väärtused leiad Supabase'i projektist: **Project Settings → API Keys**. Vana `NEXT_PUBLIC_SUPABASE_ANON_KEY` töötab samuti.
 
- `NEXT_PUBLIC_USE_MOCK=false` – rakendus kasutab Supabase'i andmebaasi.
- `NEXT_PUBLIC_USE_MOCK=true` – andmed salvestuvad ainult brauseri localStorage'isse (Supabase'i pole vaja). See on vaikimisi seade failis `.env.local`.
 
> 🔒 `.env*.local` failid on `.gitignore`'is ja neid **ei tohi** GitHubi lisada. Kasuta ainult avalikku (publishable/anon) võtit, mitte `service_role` / `sb_secret_` võtit.

Supabase'i poole seadistus (anonüümne sisselogimine, RLS SQL) on kirjas failis
[`backend/docs/BACKEND.md`](kosmeetika-app/backend/docs/BACKEND.md#2-supabasei-seaded-teeb-supabasei-poole-inimene).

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

### 5. Testid (valikuline)

```bash
npm run check     # TypeScript + ESLint + 336 testi koos katvusega (sama, mida GitHub Actions teeb)
npm run test:db   # RLS testid (vajab lokaalset PostgreSQL-i, CI-s käib automaatselt)
```

Tulemused: [`backend/docs/KONTROLLID.md`](kosmeetika-app/backend/docs/KONTROLLID.md). Rohkem: [`BACKEND.md`](kosmeetika-app/backend/docs/BACKEND.md#testid-ja-kvaliteet).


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
- [x] Nimede piirangud ja indeks (`backend/supabase/sql/01_constraints.sql`) käivitatud
- [x] RLS reeglid ja `user_id` veerg (`backend/supabase/sql/02_rls_auth.sql`) käivitatud
- [x] Anonüümsed sisselogimised lubatud (Authentication → Sign In / Providers)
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
- [x] **Turvalisus**
  - Kontrolli koos Supabase'i poolega, et Row Level Security (RLS) reeglid on paigas
  - RLS SQL on testitud ja Supabase'is käivitatud (`kosmeetika-app/backend/supabase/sql/`)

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
 
- [x] Poodide / tootjate **loetelu**
- [x] Iga pood on klikitav ja viib poe lehele (`/stores/[id]`)
- [x] **Uue poe lisamise** vorm (nimeväli + nupp „Lisa“)
- [x] Tühja loetelu korral sõnum, nt „Poode pole veel lisatud“
#### Poe leht (`/stores/[id]`)
 
- [x] Poe nimi pealkirjana
- [x] Tagasi-link avalehele
- [x] Selle poe **toodete nimekiri**
- [x] Iga toote kõrval **checkbox** „vaja juurde“
- [x] „Vaja juurde“ märgitud tooted on **nimekirja alguses** ja visuaalselt eristatud (nt paksus kirjas või värviga)
- [x] Märke muutmisel uueneb nimekirja järjekord kohe
- [x] **Uue toote lisamise** vorm (nimeväli + nupp „Lisa“)
- [x] Tühja nimekirja korral sõnum, nt „Selles poes pole veel tooteid“
#### Üldine
 
- [x] Kujundus on lihtne, selge ja töötab hästi ka **mobiilis** (kosmeetik kasutab seda tõenäoliselt poes telefonist)
- [x] Laadimise ja vea olekud on kasutajale nähtavad
- [x] Vormi saab saata ka **Enter**-klahviga
- [x] *(valikuline)* poe ja toote kustutamine
- [ ] *(valikuline)* poe ja toote nime muutmine
 

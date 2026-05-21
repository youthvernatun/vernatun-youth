# GitHub-ով վեբ կայքը բացելը

Այս նախագիծը **միայն static HTML չէ** — աշխատում է **Next.js** (վեբ) + **NestJS** (API) + **PostgreSQL** + **Redis**-ով։  
Ուստի **GitHub Pages**-ը միայնակ բավարար չէ (այն static կայքեր է հոսթում)։

Ճիշտ ճանապարհը՝ կոդը **GitHub-ում պահել**, իսկ կայքը **GitHub-ից միացված hosting**-ով բացել (անվճար տարբերակներ՝ Vercel + Railway/Render)։

---

## 1. Նախագիծը GitHub-ում

Նախագծի արմատում (`vernatun_youth/`):

```bash
git init
git add .
git commit -m "- initial commit"
```

GitHub-ում ստեղծիր նոր repository (օր. `vernatun-youth`), ապա.

```bash
git branch -M main
git remote add origin https://github.com/<ՔՈ_ՕԳՏԱՏԵՐԻ_ԱՆՈՒՆ>/vernatun-youth.git
git push -u origin main
```

`.env` և `apps/web/.env.local` git-ում **չեն մտնում** (`.gitignore`-ում են) — գաղտնիքները hosting-ի վահանակում կսահմանես։

---

## 2. Տվյալների բազա (առցանց)

Տեղական Docker-ի փոխարեն օգտագործիր ամպային PostgreSQL, օրինակ.

- [Neon](https://neon.tech)
- [Supabase](https://supabase.com) (Database բաժին)

Ստացիր `DATABASE_URL` (postgresql://…), ապա schema-ն կիրառելու համար repo արմատում.

```bash
# root .env-ում DATABASE_URL-ը դիր neon/supabase URL-ը
pnpm db:migrate
```

---

## 3. API (NestJS) — Railway կամ Render

### Railway (պարզ)

1. [railway.app](https://railway.app) → New Project → **Deploy from GitHub repo**
2. Ընտրիր `vernatun-youth` repo-ն
3. Service-ի **Root Directory** թող repo արմատը, **Start Command**.

   ```bash
   pnpm install && pnpm --filter @vernatun/database generate && pnpm --filter @vernatun/api build && pnpm --filter @vernatun/api start
   ```

4. **Variables** (մինիմում).

   | Փոփոխական | Օրինակ |
   |-----------|--------|
   | `DATABASE_URL` | Neon/Supabase URL |
   | `JWT_SECRET` | երկար պատահական string |
   | `WEB_ORIGIN` | վեբի URL (քայլ 4-ից հետո) |
   | `REDIS_HOST` | Railway Redis plugin URL-ի host |
   | `REDIS_PORT` | 6379 |
   | `API_PORT` | `4000` |

5. Railway-ում ավելացրու **Redis** plugin (BullMQ-ի համար)
6. Deploy-ից հետո վերցրու API-ի հրապարակային URL-ը, օրինակ `https://vernatun-api.up.railway.app`

### Render

Նույն env-երը Render Web Service-ում, Build.

```bash
pnpm install && pnpm --filter @vernatun/database generate && pnpm --filter @vernatun/api build
```

Start.

```bash
pnpm --filter @vernatun/api start
```

---

## 4. Վեբ (Next.js) — Vercel (GitHub-ից)

1. [vercel.com](https://vercel.com) → Add New Project → **Import Git Repository**
2. Ընտրիր `vernatun-youth`
3. **Root Directory** → `apps/web`
4. Framework՝ Next.js (ավտոմատ)
5. **Environment Variables**.

   | Փոփոխական | Արժեք |
   |-----------|--------|
   | `NEXT_PUBLIC_API_URL` | քայլ 3-ի API URL |
   | `NEXT_PUBLIC_WS_URL` | նույն API URL (Socket.IO) |

6. Deploy

Վեբի URL-ը կլինի `https://vernatun-youth.vercel.app` (կամ քո domain-ը)։

---

## 5. CORS-ը սահմանել

API-ի `WEB_ORIGIN`-ում դիր **միայն** Vercel-ի URL-ը, օրինակ.

```env
WEB_ORIGIN=https://vernatun-youth.vercel.app
```

Մի քանի origin լինելու դեպքում comma-separated.

```env
WEB_ORIGIN=https://vernatun-youth.vercel.app,https://www.քո-domain.am
```

Փոփոխությունից հետո API service-ը **վերագործարկիր**։

---

## 6. Ստուգում

1. Բացիր Vercel URL-ը
2. Գրանցում / մուտք — API-ին հասնում է
3. Admin, news, messenger — Redis + DB-ն աշխատում են

Եթե միայն blank էկրան կամ network error — ստուգիր `NEXT_PUBLIC_API_URL` և `WEB_ORIGIN`։

---

## Ինչու ոչ GitHub Pages

| | GitHub Pages | Vercel + Railway |
|--|--------------|------------------|
| Next.js server features | ❌ | ✅ |
| NestJS API | ❌ | ✅ |
| PostgreSQL | ❌ | ✅ (Neon և այլն) |
| Socket.IO chat | ❌ | ✅ |

Static export (`output: 'export'`) հնարավոր է միայն demo UI-ի համար — login, chat, admin **չեն աշխատի** առանց API-ի։

---

## CI GitHub-ում

`push` / `pull_request` main-ի վրա ավտոմատ աշխատում է `.github/workflows/ci.yml` (build + lint)։

---

## Այլը

- **Սեփական domain** — Vercel → Settings → Domains
- **SMTP** — API env-ում `SMTP_*` (email verification)
- **S3** — `S3_*` (նկարներ, chat ֆայլեր)

Հարցեր ունենաս՝ գրիր, կոնկրետ hosting (Railway / Render / Fly) կարող ենք մեկ service-ի `Dockerfile`-ով նույնպես կարգավորել։

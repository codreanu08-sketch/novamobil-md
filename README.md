# NovaMobil.md · previzualizare
În VS Code deschide NovaMobil.code-workspace. Cu Node 22 sau 24 instalat rulează în terminal
```
npm ci
npm run dev
```
Deschide http://localhost:3000/ro sau /ru. Pentru panou intră la /admin și alege „Explorează demo local”. Datele din acest mod se resetează la reîncărcare. Pagina de produs are ruta /ro/p/0 sau /ru/p/0. Pentru verificarea producției rulează npm run build, apoi npm start. După build, node export.cjs exportă magazinul offline în folderul părinte. Varianta offline folosește datele din app/data.ts, fără administrare.

## Supabase
Proiectul cuhpbprpmsvuwpgwvmcd conține deja public.orders și public.nova_catalog cu 10 exemple. Rulează integral schema.sql în Supabase SQL Editor pentru a adăuga tabelele de statistici și mesaje, funcțiile RPC și bucket-ul public de imagini. Scriptul este incremental și presupune existența tabelului orders. Catalogurile existente sunt normalizate la citire.

Pentru administrare setează în `.env.local` local sau în Environment-ul serviciului Render, exclusiv server-side: `SUPABASE_URL` (rădăcina proiectului, de forma `https://<project-ref>.supabase.co`, nu un URL REST complet), `SUPABASE_SECRET_KEY` (cheia secretă/service role din Supabase), `ADMIN_TOKEN` generat aleatoriu cu minimum 32 caractere și `PREVIEW_PASSWORD` pentru protecția HTTP Basic a preview-ului. Aplicația normalizează automat sufixul `/rest/v1` dacă a fost copiat din Data API. Nu trimite cheile prin chat sau Git. După setarea variabilelor, redeployează și intră la `/admin` cu `ADMIN_TOKEN`.

Migration-ul versionat `supabase/migrations/202612150001_admin_roles_audit.sql` adaugă tabele pentru utilizatori/roluri/permisiuni și audit, fără să modifice rânduri din comenzile existente. Nu se rulează automat și încă nu înlocuiește autentificarea shared-token din UI/API. Verifică live schema, politicile RLS și consumatorii externi ai `public.orders`; testează migration-ul pe staging și fă backup înainte de aplicare. Nu presupune că RBAC sau autentificarea individuală sunt active până când endpointurile și UI-ul sunt migrate la Supabase Auth.

Panoul include statistici pe ultimele 30 de zile, vizualizări și vizitatori per produs, timp aproximativ pe site, mesaje de contact, comenzi, cupoane, coșuri abandonate, export și retenție manuală, editarea catalogului și subcategoriilor. Produsele se pot importa în format XML sau CSV din fila Produse: se afișează întâi o previzualizare, ID-urile existente actualizează produsele, iar rândurile noi primesc ID-uri noi. Modelele sunt `public/product-import-template.csv` și `public/product-import-template.xml`. Imaginile externe nu se copiază automat; încarcă-le apoi prin editor în bucket-ul `novamobil-media`. Vizitatorii sunt numărați numai după acceptarea statisticilor anonime. Formularul de contact cere acord explicit. Imaginile WebP, PNG și JPEG (maxim 8 MB) se încarcă în bucket-ul `novamobil-media`; imaginile de meniu se schimbă din editorul categoriei. Păstrează ID-urile categoriilor 0–9 pentru colecțiile predefinite.

## Comenzi, cupoane și recuperarea coșului
Checkout-ul actual înregistrează comenzi cu plată la confirmare telefonică. Serverul/RPC-ul Supabase recalculează prețurile, reducerile, cupoanele și stocul din catalog; clientul nu poate trimite un preț propriu. Configurează și publică politica de prelucrare înainte să accepți date reale. Nu există plăți online în această versiune.

Mementourile sunt implicite dezactivate. Pentru email setează `RESEND_API_KEY` și `RECOVERY_FROM`; pentru SMS configurează `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` și webhook-ul `/api/webhooks/twilio`. Generează `CRON_SECRET` (minimum 32 caractere) și configurează un cron extern la `/api/cron/recover-carts` cu header `Authorization: Bearer <CRON_SECRET>` la fiecare 15–60 minute. Setează `SITE_URL` la domeniul public. Pentru STOP prin SMS, configurează Twilio să trimită webhook-ul la același URL, iar `TWILIO_WEBHOOK_URL` să fie URL-ul public exact. Nu trimite cheile prin chat/Git.

Preview-ul este privat implicit. După înlocuirea datelor demonstrative și aprobarea politicilor, `PUBLIC_SITE=true` publică magazinul, dar păstrează pagina `/admin` protejată de `PREVIEW_PASSWORD`; endpointurile administrative verifică `ADMIN_TOKEN` server-side. Activează `SITE_INDEXING=true` separat pentru robots.txt, sitemap și date structurate. Nu activa indexarea dacă prețurile, stocurile, imaginile sau textele sunt încă demonstrative. Exportul JSON și ștergerea după retenție sunt acțiuni administrative; comanda de retenție nu șterge comenzile.

## Verificare și lansare
Cu Python și Playwright instalate, rulează python -m playwright install chromium, npm start -- -p 3023 și în alt terminal python tests/flows.py. Testul presupune catalogul demo. Nu folosi date reale în teste.
Înainte de lansarea comercială înlocuiește imaginile și prețurile ilustrative, confirmă politicile comerciale și de confidențialitate și configurează datele de contact și SITE_URL. Checkout-ul cere confirmare telefonică; plățile online, facturarea, livrarea și autentificarea individuală a administratorilor nu sunt incluse. Testează cupoanele, stocurile și retragerea acordului de marketing în staging. Păstrează `/admin` privat.
Pentru GitHub creează un depozit privat gol novamobil-md și publică proiectul din Source Control în VS Code. Pentru lansare comercială importă depozitul în Vercel pe un plan comercial și setează variabilele pe server.

## Interfața NovaMobil
Logo-ul ales este public/brand/nova.svg, cu litere DM Sans convertite în contururi. Paleta este definită în app/style.css. Pagina editorială folosește public/interior.webp. Noutățile sunt ultimele patru produse în ordinea din catalog, recomandările sunt editoriale, iar subcategoriile demonstrative și colecțiile folosesc ID-urile inițiale. În catalogul de producție completează subcategoriile din datele comerciale și stabilește ordinea produselor. Datele și prețurile din previzualizarea offline sunt incluse local. Pentru verificarea cu Supabase se folosește aplicația Next.js, cu variabilele serverului descrise mai sus.

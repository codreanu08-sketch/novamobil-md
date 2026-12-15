# NovaMobil.md · previzualizare
În VS Code deschide NovaMobil.code-workspace. Cu Node 22 sau 24 instalat rulează în terminal
```
npm ci
npm run dev
```
Deschide http://localhost:3000/ro sau /ru. Pentru panou intră la /admin și alege „Explorează demo local”. Datele din acest mod se resetează la reîncărcare. Pagina de produs are ruta /ro/p/0 sau /ru/p/0. Pentru verificarea producției rulează npm run build, apoi npm start. După build, node export.cjs exportă magazinul offline în folderul părinte. Varianta offline folosește datele din app/data.ts, fără administrare.

## Supabase
Proiectul cuhpbprpmsvuwpgwvmcd conține deja public.orders și public.nova_catalog cu 10 exemple. Rulează integral schema.sql în Supabase SQL Editor pentru a adăuga tabelele de statistici și mesaje, funcțiile RPC și bucket-ul public de imagini. Scriptul este incremental și presupune existența tabelului orders. Catalogurile existente sunt normalizate la citire.

Pentru administrare setează în `.env.local` local sau în Environment-ul serviciului Render, exclusiv server-side: `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (cheia secretă/service role din Supabase), `ADMIN_TOKEN` generat aleatoriu cu minimum 32 caractere și `PREVIEW_PASSWORD` pentru protecția HTTP Basic a preview-ului. Nu trimite cheile prin chat sau Git. După setarea variabilelor, redeployează și intră la `/admin` cu `ADMIN_TOKEN`.

Panoul include statistici pe ultimele 30 de zile, vizualizări și vizitatori per produs, timp aproximativ pe site, mesaje de contact, comenzi, editarea catalogului și subcategoriilor. Vizitatorii sunt numărați numai după acceptarea statisticilor anonime. Formularul de contact cere acord explicit. Imaginile WebP, PNG și JPEG (maxim 8 MB) se încarcă în bucket-ul `novamobil-media`; imaginile de meniu se schimbă din editorul categoriei. Păstrează ID-urile categoriilor 0–9 pentru colecțiile predefinite.

## Verificare și lansare
Cu Python și Playwright instalate, rulează python -m playwright install chromium, npm start -- -p 3023 și în alt terminal python tests/flows.py. Testul presupune catalogul demo. Nu folosi date reale în teste.
Înainte de lansarea comercială înlocuiește imaginile, variantele și prețurile ilustrative, confirmă politicile comerciale și de confidențialitate și configurează datele de contact și SITE_URL. Checkout-ul este încă demonstrativ și nu salvează comenzi; nu accepta plăți sau date reale de comandă până la implementarea validării server-side, a plăților și a protecțiilor anti-abuz. Stabilește retenția solicitărilor și oferă utilizatorilor o cale de retragere/ștergere a consimțământului. Păstrează `/admin` privat.
Pentru GitHub creează un depozit privat gol novamobil-md și publică proiectul din Source Control în VS Code. Pentru lansare comercială importă depozitul în Vercel pe un plan comercial și setează variabilele pe server.

## Interfața NovaMobil
Logo-ul ales este public/brand/nova.svg, cu litere DM Sans convertite în contururi. Paleta este definită în app/style.css. Pagina editorială folosește public/interior.webp. Noutățile sunt ultimele patru produse în ordinea din catalog, recomandările sunt editoriale, iar subcategoriile demonstrative și colecțiile folosesc ID-urile inițiale. În catalogul de producție completează subcategoriile din datele comerciale și stabilește ordinea produselor. Datele și prețurile din previzualizarea offline sunt incluse local. Pentru verificarea cu Supabase se folosește aplicația Next.js, cu variabilele serverului descrise mai sus.

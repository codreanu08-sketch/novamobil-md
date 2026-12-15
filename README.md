# NovaMobil.md · previzualizare
În VS Code deschide NovaMobil.code-workspace. Cu Node 22 sau 24 instalat rulează în terminal
```
npm ci
npm run dev
```
Deschide http://localhost:3000/ro sau /ru. Pentru panou intră la /admin și alege „Explorează demo local”. Datele din acest mod se resetează la reîncărcare. Pagina de produs are ruta /ro/p/0 sau /ru/p/0. Pentru verificarea producției rulează npm run build, apoi npm start. După build, node export.cjs exportă magazinul offline în folderul părinte. Varianta offline folosește datele din app/data.ts, fără administrare.

## Supabase
Proiectul cuhpbprpmsvuwpgwvmcd conține deja public.orders și public.nova_catalog cu 10 exemple. Schema din schema.sql este incrementală și presupune existența tabelului orders. Nu este nevoie să o rulezi din nou. Fără configurare se folosesc datele demo incluse în proiect.
Pentru acces real în panou setează în .env.local la rădăcină, exclusiv pe server, SUPABASE_URL=https://cuhpbprpmsvuwpgwvmcd.supabase.co, SUPABASE_SECRET_KEY din Supabase și ADMIN_TOKEN generat aleatoriu (minim 32 caractere, de exemplu node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"). Nu trimite cheile prin chat sau Git. Repornește serverul și introdu ADMIN_TOKEN în /admin. Catalogul se salvează integral, pentru un singur administrator. Pune imagini WebP în public și indică /nume.webp în editor. Păstrează ID-urile categoriilor 0–9 pentru colecțiile predefinite. Clienții sunt grupați după telefon din ultimele 500 de comenzi. Schimbarea stării unei comenzi se aplică imediat.

## Verificare și lansare
Cu Python și Playwright instalate, rulează python -m playwright install chromium, npm start -- -p 3023 și în alt terminal python tests/flows.py. Testul presupune catalogul demo. Nu folosi date reale în teste.
Înainte de lansare înlocuiește imaginile generate, variantele, prețurile și datele comerciale, confirmă politica de livrare și de retur, configurează telefonul, emailul și SITE_URL. Calculatorul este orientativ. Comanda este exclusiv simulată. Adaugă fluxul de checkout cu validarea prețurilor pe server și protecție anti-abuz, autentificarea individuală pentru administratori și politicile de date înainte de a colecta date reale. Verifică indexarea, elimină noindex de pe magazin abia la lansare. Păstrează /admin privat.
Pentru GitHub creează un depozit privat gol novamobil-md și publică proiectul din Source Control în VS Code. Pentru lansare comercială importă depozitul în Vercel pe un plan comercial și setează variabilele pe server.

## Interfața NovaMobil
Logo-ul ales este public/brand/nova.svg, cu litere DM Sans convertite în contururi. Paleta este definită în app/style.css. Pagina editorială folosește public/interior.webp. Noutățile sunt ultimele patru produse în ordinea din catalog, recomandările sunt editoriale, iar subcategoriile demonstrative și colecțiile folosesc ID-urile inițiale. În catalogul de producție completează subcategoriile din datele comerciale și stabilește ordinea produselor. Datele și prețurile din previzualizarea offline sunt incluse local. Pentru verificarea cu Supabase se folosește aplicația Next.js, cu variabilele serverului descrise mai sus.

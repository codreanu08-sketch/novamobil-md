# NovaMobil · verificare și publicare

Ramura păstrează accesul existent până la activarea explicită a noului mod de autentificare. Nu introduce secrete în Git. Folosește o copie de test a bazei și un serviciu Render separat pentru verificare.

## Administrare

1. Aplică migrarea 202612150001_admin_roles_audit.sql pe copia de test dacă lipsește. Creează utilizatorul proprietarului în Supabase Auth și confirmă identitatea. Adaugă în nova_admin_users UUID-ul verificat, emailul, rolul super_admin și is_active=true. Înregistrarea unui cont de client nu acordă drepturi de administrare.
2. Configurează ADMIN_AUTH_MODE=supabase pe serviciul de test. Păstrează PREVIEW_PASSWORD. Verifică autentificarea proprietarului, refuzul pentru un cont obișnuit, pentru tokenul comun și după dezactivarea contului. Verifică modificarea unui produs și actorul din jurnal. Accesul pe roluri limitate necesită răspunsuri API distincte. Sesiunea se păstrează în memorie până la reîncărcare sau expirare.
3. Repetă după validare în producție. Elimină cheia comună după tranziție. Revenirea temporară la modul legacy necesită ADMIN_TOKEN configurat și autorizarea proprietarului.

## Catalog

Fă un backup înainte de migrare. Verifică ID-urile unice și referințele categoriilor. Rulează 202612150002_catalog_index.sql o singură dată, într-o perioadă fără importuri. Tranzacția blochează scrierile în catalog pe durata inițializării. Pe copie, compară numărul de produse, prețurile și stocurile cu documentul original. Testează editarea, comanda și anularea. Verifică timpul de scriere la volumul real. Activează CATALOG_INDEX_ENABLED=true pentru citirea pe loturi în sitemap numai după validare. Dezactivează opțiunea pentru a reveni la citirea din JSON. Dacă sincronizarea afectează scrierile, dezactivează opțiunea și apoi triggerul nova_catalog_projection. Înainte de reactivare, resincronizează sub blocare în aceeași tranzacție.

Documentul rămâne sursa de adevăr pentru checkout. Indexul este o proiecție de citire. Migrarea magazinului și a tranzacțiilor de stoc la nivel de produs rămâne o etapă separată. Nu activa indexarea publică pentru conținut demonstrativ.

## Render

Setează SITE_URL la originea HTTPS reală. Verifică adresele vechi, canonical, hreflang, robots.txt și sitemap.xml în ambele limbi. PUBLIC_SITE și SITE_INDEXING rămân comutatoare independente. Testează pornirea după inactivitate. Trecerea la o instanță permanent activă necesită o decizie privind costul.

## Teste locale

Într-un mediu fără chei de producție, rulează npm ci, npm run build și PREVIEW_PASSWORD=local-only-test npm start -- -H 127.0.0.1 -p 3023. Rulează python tests/flows.py cu Playwright și Chromium instalate. CHROMIUM_PATH permite selectarea binarului local. Testul verifică refuzul comenzii când Supabase lipsește. Pentru comenzi reușite este necesară o bază de test.

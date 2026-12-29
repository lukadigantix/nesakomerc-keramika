# Objava prodavnice na cPanel

Prodavnica je na `nesakomerckeramika.com`, a backend API na `api.nesakomerckeramika.com`.

Build se radi **isključivo lokalno**. Na server ide gotov build sa svojim `node_modules`, pa se tamo ne pokreće `npm install`.

**Redosled:** novi backend (sa migracijama) → panel → prodavnica, sve u istom terminu. Uz stari backend ne rade mapa sajta, preusmeravanje starih adresa i cena transporta.

## 1. Lokalno: napravi arhivu

1. Ugasi `npm run dev`, jer skripta briše `.next/`, koji koristi i razvojni server.
2. Pokreni:

```bash
npm run build:cpanel
```

Rezultat je `deploy/nesa-komerc-prodavnica-cpanel.zip`:

```
server.js              <- startup fajl
package.json
.next/standalone/      <- Next server, minimalni node_modules, static i public
```

Build čita podatke sa `api.nesakomerckeramika.com`, pa API mora da radi. Izvorni kod se ne šalje.

Potreban je i `.env.production`. Git ga ne čuva, pa ga na drugom računaru napravi sa ovim sadržajem:

```
NEXT_PUBLIC_API_URL=https://api.nesakomerckeramika.com/api/v1
NEXT_PUBLIC_IMAGE_BASE_URL=https://api.nesakomerckeramika.com
NEXT_PUBLIC_SITE_URL=https://nesakomerckeramika.com
```

## 2. cPanel: provera Node.js aplikacije (prvi put)

Aplikacija za prodavnicu na serveru već postoji; otvori je u **Setup Node.js App** i proveri:

| Polje | Vrednost |
|---|---|
| Node.js version | 22.x (najmanje 20.15) |
| Application mode | Production |
| Application startup file | `server.js` |

Pre izmene zapiši stare vrednosti, da možeš da se vratiš.

**Environment variables:**

```
NODE_ENV=production
NODE_OPTIONS=--disable-wasm-trap-handler --max-old-space-size=512
```

`NODE_OPTIONS` je obavezan: bez njega server na CloudLinux hostingu može da padne pri pokretanju. `PORT` i `HOSTNAME` se ne upisuju.

## 3. Slanje

1. File Manager → Application root (uključi „Show Hidden Files“).
2. **Prvi put sačuvaj staru verziju:** preimenuj `.next` u `.next-stari`, `server.js` u `server-stari.js` i `package.json` u `package-stari.json`. Kod sledećih objava samo obriši `.next`.
3. Otpremi zip, raspakuj ga u isti folder i obriši zip.
4. Setup Node.js App → **Restart**. Ne pokreći „Run NPM Install“.

## 4. Provera

- početna, kategorija, artikal i pretraga
- korpa i naručivanje, zajedno sa cenom dostave
- prijava kupca
- `https://nesakomerckeramika.com/sitemap.xml` otvara spisak strana

**Povratak na staru verziju:** obriši nove `.next`, `server.js` i `package.json`, vrati stara imena i vrednosti, pa Restart. Stara prodavnica uz novi backend i dalje nudi Bex za 1.000 RSD, a takve narudžbine backend odbija.

## Na šta paziti

- **Adrese se ugrađuju pri buildu**, iz `.env.production`. Izmena u cPanel-u nema efekta; posle promene mora nova arhiva. Skripta namerno ne koristi `.env.local`.
- **`CORS_ORIGIN` na backendu** mora da sadrži `https://nesakomerckeramika.com`.
- **Adresa sa `www`:** sajt se otvara i na `www.nesakomerckeramika.com`, ali API tu adresu ne dozvoljava, pa prijava i naručivanje sa nje ne rade. U cPanel-u preusmeri `www` na adresu bez `www`, ili dodaj i nju u `CORS_ORIGIN`.
- **Izmene iz panela:** podnožje, radno vreme i brendovi na sajtu mogu da kasne do sat vremena.
- **Memorija:** u lokalnoj proveri arhive proces je pod opterećenjem trošio oko 380 MB.

## Ako sajt ne radi

| Šta vidiš | Uzrok |
|---|---|
| `Cannot allocate Wasm memory for new instance` | Nedostaje `--disable-wasm-trap-handler` u `NODE_OPTIONS`. |
| `Nedostaje .next/standalone/server.js` | Arhiva nije raspakovana u Application root. |
| Stranica bez izgleda | Ostao je stari `.next`: obriši ga, raspakuj ponovo i uradi Restart. |

Greške pri pokretanju su u `stderr.log` u folderu aplikacije.

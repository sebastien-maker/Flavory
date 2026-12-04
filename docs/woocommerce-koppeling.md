# Koppeling met WooCommerce

De nieuwe site (Astro, Netlify) toont de producten en heeft het winkelmandje. WooCommerce (WordPress) blijft de winkel: prijs, voorraad, afrekenen, betalen, orders en mails.

## Hoe het werkt

1. **Prijs en voorraad.** Elke keuze in Keystatic heeft een veld *WooCommerce-product-ID*. Bij elke build haalt de site prijs en voorraad van die producten op uit WooCommerce. In de browser worden ze nog eens ververst via `/woo-api/…`, een proxy op Netlify, omdat WooCommerce geen CORS-header voor andere domeinen meestuurt.
2. **Afrekenen.** De knop *Afrekenen* stuurt de bezoeker naar `<winkel>/?flavory_cart=13647:1,19757:2`. De plugin *Flavory cart bridge* maakt daarmee het WooCommerce-winkelmandje aan en stuurt door naar de checkout.
3. **Een box zonder WooCommerce-ID** kan niet afgerekend worden. Het winkelmandje toont dan een melding om via e-mail te bestellen.

Het adres van de winkel staat op twee plaatsen in `netlify.toml`: `PUBLIC_WOO_URL` en de `/woo-api/*`-proxy. Bij de lancering worden beide `https://www.flavory.wine` (zie `docs/lancering.md`).

## Stap 1: producten in WooCommerce (Bart)

- **Elke box die op de site te koop is, bestaat als eigen product in WooCommerce**, met prijs, SKU, EAN en voorraad.
- **Het product moet gepubliceerd zijn.** "Verborgen in de catalogus" mag wel, maar een concept of privéproduct kan niemand kopen.
- **Het product-ID** vind je in de adresbalk als je het product bewerkt (`post.php?post=13647`). Vul het in Keystatic in: Producten → Keuzes → WooCommerce-product-ID.

## Stap 2: plugin installeren (Bart)

1. Zet `integrations/wordpress/flavory-cart-bridge.php` in `wp-content/mu-plugins/` op de server, via FTP of het bestandsbeheer van de hosting. Een *must-use plugin* staat altijd aan en kan niet per ongeluk uitgezet worden.
2. Test het door `https://flavory.wine/?flavory_cart=13647:1` te openen. Je moet op de checkout landen met één box Italië vs Spanje in het winkelmandje.
3. Werkt dat, dan werkt de knop *Afrekenen* op https://flavory2.netlify.app ook.

De plugin kan ook nu al op de huidige site staan. Zonder `?flavory_cart=` in de URL doet hij niets.

## Stap 3: lancering

De lancering volgt `docs/lancering.md`. WordPress komt op **`www.flavory.wine`**, en niet op `shop.flavory.wine`, omdat de server van Combell `www` al kent. Zo kan elke stap zonder hostingtoegang teruggedraaid worden.

### Doorverwijzing van www naar de nieuwe site (versie 1.4.0)

Na de lancering stuurt de plugin elke pagina op `www.flavory.wine` die niet bij de kassa hoort met een 301 naar dezelfde URL op `flavory.wine`. `www` wijst naar de server van Combell, niet naar Netlify: deze doorverwijzing gebeurt dus in WordPress, en een wijziging in de Netlify-code verandert er niets aan.

- **Tot versie 1.3.0** viel de querystring weg (`utm_*`, `?ref=` van de quizwedstrijd, `fbclid`), en elke doorverwijzing kostte ongeveer 1 s omdat eerst heel WordPress en WooCommerce laadden.
- **Vanaf versie 1.4.0** blijft de volledige querystring behouden. Voor de home, `/quiz/...`, `/shop/` met de productpagina's en `/black-friday/...`, met alleen campagneparameters (`utm_*`, `ref`, `fbclid`, `gclid` ...), gebeurt de doorverwijzing meteen na de mu-plugins, vóór WooCommerce laadt.
- **Ongewijzigd:** winkelmandje, kassa en account (`/shop/winkelwagen/`, `/shop/afrekenen/`, `/shop/mijn-account/`), `/wp-json/` (Postalux), `/wc-api/` en `?wc-api=` (Mollie), `?flavory_cart=` en `wp-admin`.
- **Installeren:** het bestand vervangen in `wp-content/mu-plugins/` (FTP of bestandsbeheer van Combell). Een merge op GitHub zet dit bestand **niet** op de server.
- **Nakijken na installatie:** `curl -sI "https://www.flavory.wine/quiz?utm_source=test&ref=abc"` geeft `Location: https://flavory.wine/quiz?utm_source=test&ref=abc` en `X-Redirect-By: Flavory`; `https://www.flavory.wine/shop/afrekenen/` en `https://www.flavory.wine/wp-json/wc/store/v1/products` werken zoals voordien.

### Rechtstreeks naar de kassa (versie 1.5.0)

Tot versie 1.4.0 kostte de overdracht van het winkelmandje twee volledige starts van WordPress na elkaar: eerst `/?flavory_cart=...` (mandje vullen, doorverwijzen), dan de kassapagina. Gemeten op 23 november 2026: 1,7 tot 3,0 s voor de eerste stap en 2,6 tot 2,9 s voor de tweede.

- **Vanaf versie 1.5.0** wijst de link van de site naar de kassa zelf: `https://www.flavory.wine/shop/afrekenen/?flavory_cart=15718:1`. De plugin vult het mandje en laat de kassa in dezelfde aanvraag laden. Een scriptje haalt `?flavory_cart=...` daarna uit de adresbalk.
- **De oude link blijft werken.** `/?flavory_cart=...` vult het mandje en verwijst door, zoals voorheen. Een oudere plugin op de server behandelt de nieuwe link ook: hij vult het mandje en verwijst door naar de kassa. De volgorde van installeren en mergen is dus veilig in beide richtingen.
- **Installeren:** het bestand vervangen in `wp-content/mu-plugins/` (FTP of bestandsbeheer van Combell). Bewaar eerst een kopie van het oude bestand. Een fout in een must-use plugin legt de kassa plat; staat de kassa na het uploaden niet meer op, zet dan meteen het oude bestand terug.
- **Nakijken na installatie:**
  1. `curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "https://www.flavory.wine/shop/afrekenen/?flavory_cart=15718:1"` geeft `200` zonder doorverwijzing (met de oude plugin: `302` naar `/shop/afrekenen/`).
  2. Open dezelfde link in een browser: de kassa toont één rode Standaard-box met de juiste prijs, en in de adresbalk staat alleen `/shop/afrekenen/`.
  3. De oude link `https://www.flavory.wine/?flavory_cart=15718:1` verwijst nog door naar de kassa.
  4. Plaats één testbestelling tot aan de betaalpagina van Mollie.

### Fonts van de kassa

De kassa op `www.flavory.wine` vraagt haar vier fonts nog op het oude adres: `https://flavory.wine/wp-content/uploads/...` (TheSans Bold, Montserrat Medium, Medium Italic en Bold). Die bestanden staan daarom ook in deze repo, onder `public/wp-content/uploads/`, en `netlify.toml` stuurt er de header `Access-Control-Allow-Origin: https://www.flavory.wine` bij mee. Zonder die header weigert de browser het font en toont de kassa een vervangfont.

Dit is een overbrugging. De echte oplossing zit in WordPress: de fonts daar laten verwijzen naar `www.flavory.wine`. Is dat gebeurd, dan mogen de map `public/wp-content/` en de regel in `netlify.toml` weg.

## Stap 4: testen

- Bestel naar een Belgisch en een Nederlands adres, met Bancontact en iDEAL. Gebruik een kortingscode van 100% of de testmodus van de betaalprovider.
- Controleer:
  - komt het winkelmandje juist over (aantallen, twee verschillende boxen)?
  - gratis verzending vanaf 2 boxen
  - leeftijdscheck
  - orderbevestiging
  - de aankoopmeting (`purchase`) in GA4

## Promoties (kortingsprijzen)

Een promotie stel je in WooCommerce in: vul bij het product de *actieprijs* in, en via *Inplannen* de begin- en einddatum. De site doet de rest:

- **Op de site.** Kaarten, productpagina's en het winkelmandje tonen de gewone prijs doorstreept naast de actieprijs.
- **Voor Google.** De productgegevens (Offer) en de merchant feed (`sale_price`) gebruiken de actieprijs.
- **Einddatum.** De Store API van WooCommerce geeft de einddatum van een promotie niet mee. Versie 1.3.0 van de plugin *Flavory cart bridge* voegt ze toe (`extensions.flavory.sale_end`). Zet dus de nieuwe versie van `integrations/wordpress/flavory-cart-bridge.php` in `wp-content/mu-plugins/`. Zonder die versie werken de kortingsprijzen wel, maar blijft `priceValidUntil` op een jaar na de build staan.
- **Na het einde van de promotie** moet de site opnieuw bouwen, anders blijft de actieprijs in de productgegevens en de feed staan. De prijs op de pagina zelf wordt wel in de browser ververst. Start dan een deploy in Netlify (er is geen automatische build meer, zie hieronder).

De campagnepagina `/black-friday/` en de aankondigingsbalk zet je aan met `SITE.campaign` in `src/lib/site.ts`.

## Geen build bij productwijzigingen meer

Van oktober tot december 2026 startte een webhook in WooCommerce (*Product bijgewerkt*) bij elke productwijziging een build via de Netlify build hook "WooCommerce voorraad en prijs". Ook elke bestelling, want die past de voorraad aan. In november was dat drie op de vier builds, telkens 15 punten.

Sinds 1 december 2026 lopen prijs, voorraad en checkout via Shopify: de site ververst ze bij elke paginaload in de browser, en Shopify telt de voorraad zelf af. Op 4 december 2026 is die build hook in Netlify verwijderd (Sébastien). Zet hem niet opnieuw aan: de site bouwt bij een merge naar `main`, en een prijswijziging in Shopify verschijnt meteen op de pagina. Wijzig je een prijs in Shopify zonder merge, start dan zelf een deploy, zodat ook de productgegevens voor Google kloppen.

## Nog te doen

- **Cross-domain meting in GA4** voor `flavory.wine` en `www.flavory.wine`, zodat een aankoop aan de juiste bron wordt toegekend.

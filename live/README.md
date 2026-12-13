# Konserttilähetykset

Erillinen staattinen sivu näytetään osoitteessa https://grooveimmat.live/live/.
Se ei muuta äänestyspalvelun konttia. Sivulla on yksi YouTube-soitin, joka
valitsee lähetyksen annettujen alkamisaikojen perusteella ja tarkistaa vaihdon
10 sekunnin välein. Se ei tarkista YouTubesta, onko lähetys todella käynnissä.
Ennen ensimmäistä alkamisaikaa näytetään ensimmäinen lähetys, ja alkamisaikojen
välillä viimeksi alkanut lähetys. Myös viimeinen lähetys jää näkyviin.
Selaimen kellon tulee olla oikein. Toiston käynnistäminen voi vaatia katsojan
klikkauksen, myös lähetyksen vaihduttua.

## YouTuben asetukset

Salli upotus jokaiselle neljälle lähetykselle YouTube Studiossa:
Live Control Room / Suorien lähetysten hallinta → Hallinnoi → valitse lähetys
→ Muokkaa → Lisenssi → Salli upottaminen → Tallenna. Tarkista myös, että
lähetykset ovat katsojien katsottavissa. Tarkemmat ohjeet:
[StreamYard: Enable Embedding for your YouTube Streams](https://support.streamyard.com/hc/en-us/articles/7643633671572-Enable-Embedding-for-your-YouTube-Streams).
YouTube voi estää yksittäisen lähetyksen toiston muista syistä. Sivulla on
suorat YouTube-linkit varavaihtoehtona.

## Äänestysten yhteenveto

Osoitteessa https://grooveimmat.live/live/yhteenveto/ on erillinen
yhteenvetonäkymä. Tulokset haetaan saman palvelimen nykyisestä
`/api/admin`-rajapinnasta, joten ne näkyvät vain hallintaan kirjautuneille.
Myös keskeneräisten äänestysten tulokset näkyvät hallinnalle. Sivun
avaaminen ei muuta ääniä tai muita äänestysasetuksia. Kirjautumislinkki avaa
hallinnan uuteen välilehteen; palaa kirjautumisen jälkeen yhteenvetoon.

Sivu näyttää kunkin konsertin ja setin kappaleiden äänimäärät ja keskiarvot
sekä kaikkien konserttien yhteenlasketut tulokset. Kaikkien konserttien
kappalelistassa yhdistetään samalla nimellä nimetyt kappaleet kirjainkoosta
ja ylimääräisistä välilyönneistä riippumatta; eri kirjoitusasut jäävät
erilleen. Yleiset nimeämättömät kohdat kuten `Kappale 2` ja `Encore` näytetään
erikseen, koska niiden perusteella ei voi päätellä kappaleen nimeä. Väärät
tai puuttuvat nimet vaikuttavat siten yhdistelyyn; hallinnassa voi muokata
vain vielä odottavien kappaleiden nimiä. Keskiarvot lasketaan annettujen pisteiden summasta ja
äänimäärästä, joten eri määrät ääniä saaneet kappaleet painottuvat oikein.
Äänimäärä tarkoittaa kappaleille annettuja ääniä, ei eri äänestäjien määrää.

Tiedot ladataan sivua avattaessa ja päivitetään 30 sekunnin välein sivun
ollessa näkyvissä. Jos yhteys katkeaa, viimeksi saadut tiedot jäävät näkyviin
varoituksen kanssa. Kirjautumisen päättyessä tiedot piilotetaan ja käyttäjää
pyydetään kirjautumaan uudelleen. Näkymä käyttää samaa staattisen sivuston
konttia ja `/live/`-välitystä kuin lähetyssivu, eikä tarvitse tietokannan
tunnuksia tai muutoksia äänestyspalveluun.

## Käyttö

Käynnistä omana Compose-projektinaan projektin juurihakemistossa:

```bash
docker compose -p grooveimmat-live -f live/compose.yaml up -d
curl -f http://127.0.0.1:8081/
```

Isäntäkoneen nginxin HTTPS-palvelinlohkossa on oltava tiedoston
`nginx-location.conf` mukaiset `location`-lohkot. Ne ohjaavat vain `/live`- ja
`/live/`-polut konttiin; muu liikenne jää äänestyspalvelulle. Tarkista
muutosten jälkeen `sudo -A nginx -t` ja lataa nginx uudelleen. Tällä
palvelimella lohkot ovat tiedostossa `/etc/nginx/grooveimmat-live-location.conf`,
joka on sisällytetty HTTPS-palvelinlohkoon tiedostossa
`/etc/nginx/conf.d/default.conf`. Alkuperäinen asetus on varmuuskopiossa
`/etc/nginx/conf.d/default.conf.before-live`.

Lähetyksiä tai aikoja muutetaan tiedoston `site/index.html` listassa.
Järjestä kohdat alkamisajan mukaiseen järjestykseen ja käytä `data-start`-arvossa
aikavyöhykkeellistä ISO 8601 -aikaa. `data-video` on YouTube-videon ID ja
linkki saman videon osoite. Sidottu hakemisto päivittyy konttiin ilman sen
uudelleenkäynnistystä; päivitä selain muutosten jälkeen.

Sivun pysäytys: `docker compose -p grooveimmat-live -f live/compose.yaml down`.

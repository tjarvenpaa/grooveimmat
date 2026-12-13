# Grooveimmat 2026 – tuotantopalvelimen käyttöönotto

## Vaatimukset

- Docker ja Docker Compose
- Toimiva MongoDB
- `grooveimmat-2026-1.0.0.tar`
- `compose.yaml` (projektipaketista)

## Käyttöönotto

Aja Linux-palvelimella Bash-komentotulkissa samassa hakemistossa:

```bash
# Lataa Docker-image
docker load -i grooveimmat-2026-1.0.0.tar

# Luo asetustiedosto
cat > .env <<'EOF'
GROOVE_IMAGE=grooveimmat-2026:1.0.0
GROOVE_PORT=8080
GROOVE_BIND_ADDRESS=127.0.0.1
GROOVE_DATABASE=TJA-DB2026
GROOVE_ADMIN_USERNAME=tja
GROOVE_SECRETS_DIR=./secrets
GROOVE_SECURE_COOKIE=true
GROOVE_PROXY_IP=
EOF

# Luo secret-hakemisto
umask 077
mkdir -p secrets

# Aseta hallinnan salasana
read -rsp "Admin password: " PASSWORD; echo
printf '%s' "$PASSWORD" > secrets/Admin__Password
unset PASSWORD

# Aseta MongoDB-yhteysosoite tunnuksineen
read -rsp "MongoDB URI: " MONGO_URI; echo
printf '%s' "$MONGO_URI" > secrets/Mongo__ConnectionString
unset MONGO_URI

# Aseta secret-tiedostojen käyttöoikeudet
sudo chown 1654:1654 secrets
sudo chmod 700 secrets
sudo chown 1654:1654 secrets/*
sudo chmod 400 secrets/*

# compose.yaml mounttaa secrets-hakemiston vain luku -tilassa sovelluksen /run/secrets-polkuun

# Käynnistä sovellus
docker compose up -d --pull never

# Tarkista lokit ja sovelluksen tila
docker compose logs --tail=100 groove
curl http://localhost:8080/healthz
```

## Reverse proxy

HTTPS → `127.0.0.1:8080`

WebSocket-tuki käyttöön ja proxyn todellinen IP-osoite `.env`-tiedoston `GROOVE_PROXY_IP`-kenttään.

## Reitit

| Reitti | Käyttötarkoitus |
| --- | --- |
| `/` | Äänestys |
| `/Hallinta` | Hallinta (tunnus `tja`) |
| `/Tulos` | 16:9-tulosgrafiikka |
| `/Tulos/Pysty` | 9:16-tulosgrafiikka |
| `/healthz` | Liveness-tarkistus |

Erillisen konserttilähetyssivun ohjeet: [live/README.md](live/README.md).

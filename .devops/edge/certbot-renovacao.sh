#!/bin/sh
# Emissão e renovação do certificado Let's Encrypt pelo desafio HTTP-01 (spec 031).
# O nginx da borda serve /.well-known/acme-challenge/ a partir do volume certbot-webroot
# e recarrega sozinho quando o certificado muda.
set -u

DOMINIO="${ARQUEATEC_DOMAIN:?Defina ARQUEATEC_DOMAIN}"
EMAIL="${LETSENCRYPT_EMAIL:?Defina LETSENCRYPT_EMAIL}"
WEBROOT=/var/www/certbot
STAGING=""
if [ "${LETSENCRYPT_STAGING:-false}" = "true" ]; then
    STAGING="--staging"
    echo "certbot: usando o ambiente de testes (staging) do Let's Encrypt" >&2
fi

emitir() {
    certbot certonly --webroot -w "$WEBROOT" \
        --cert-name "$DOMINIO" -d "$DOMINIO" -d "www.$DOMINIO" \
        --email "$EMAIL" --agree-tos --no-eff-email --non-interactive \
        --keep-until-expiring $STAGING
}

# Dá tempo para a borda subir e servir o desafio.
sleep 15

while :; do
    if [ -s "/etc/letsencrypt/live/${DOMINIO}/fullchain.pem" ]; then
        certbot renew --webroot -w "$WEBROOT" --non-interactive --quiet \
            || echo "certbot: falha na renovação; nova tentativa em 12 h" >&2
        sleep 43200
    elif emitir; then
        echo "certbot: certificado emitido para ${DOMINIO} e www.${DOMINIO}" >&2
    else
        echo "certbot: emissão falhou (DNS apontando para a VM? porta 80 aberta?). Nova tentativa em 1 h" >&2
        sleep 3600
    fi
done

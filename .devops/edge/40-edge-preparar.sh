#!/bin/sh
# Executado pelo entrypoint oficial do nginx antes de o servidor subir (spec 031):
# 1. gera a lista de IPs do painel a partir de ARQUEATEC_ADMIN_ALLOWED_IPS;
# 2. aponta o TLS para o certificado do Let's Encrypt ou, até a primeira emissão, um autoassinado;
# 3. deixa em segundo plano um vigia que recarrega o nginx quando o certificado muda.
set -eu

DOMINIO="${ARQUEATEC_DOMAIN:?Defina ARQUEATEC_DOMAIN}"
LE_DIR="/etc/letsencrypt/live/${DOMINIO}"
TLS_DIR=/etc/nginx/edge/tls
AUTOASSINADO_DIR=/etc/nginx/edge/autoassinado
ALLOWLIST=/etc/nginx/edge/admin-allowlist.geo

log() { echo "edge: $*" >&2; }

gerar_allowlist() {
    tmp="${ALLOWLIST}.tmp"
    : > "$tmp"
    antigo_ifs="$IFS"
    IFS=','
    for entrada in ${ARQUEATEC_ADMIN_ALLOWED_IPS:-}; do
        entrada=$(printf '%s' "$entrada" | tr -d ' \t\r\n')
        [ -z "$entrada" ] && continue
        if printf '%s' "$entrada" | grep -Eq '^([0-9]{1,3}\.){3}[0-9]{1,3}(/[0-9]{1,2})?$|^[0-9A-Fa-f:]*:[0-9A-Fa-f:]*(/[0-9]{1,3})?$'; then
            printf '%s 1;\n' "$entrada" >> "$tmp"
        else
            IFS="$antigo_ifs"
            log "entrada inválida em ARQUEATEC_ADMIN_ALLOWED_IPS: '$entrada' (use IP ou CIDR, separados por vírgula)"
            exit 1
        fi
    done
    IFS="$antigo_ifs"
    if [ ! -s "$tmp" ]; then
        log "ARQUEATEC_ADMIN_ALLOWED_IPS vazio: o painel responderá 404 para todos"
    else
        log "painel liberado para $(wc -l < "$tmp" | tr -d ' ') entrada(s) da lista de IPs"
    fi
    mv "$tmp" "$ALLOWLIST"
}

escolher_certificado() {
    if [ -s "$LE_DIR/fullchain.pem" ] && [ -s "$LE_DIR/privkey.pem" ]; then
        ln -sfn "$LE_DIR/fullchain.pem" "$TLS_DIR/fullchain.pem"
        ln -sfn "$LE_DIR/privkey.pem" "$TLS_DIR/privkey.pem"
        log "usando certificado Let's Encrypt de ${DOMINIO}"
        return
    fi
    if [ ! -s "$AUTOASSINADO_DIR/fullchain.pem" ]; then
        openssl req -x509 -nodes -newkey rsa:2048 -days 30 -subj "/CN=${DOMINIO}" \
            -keyout "$AUTOASSINADO_DIR/privkey.pem" -out "$AUTOASSINADO_DIR/fullchain.pem" 2>/dev/null
        chmod 600 "$AUTOASSINADO_DIR/privkey.pem"
    fi
    ln -sfn "$AUTOASSINADO_DIR/fullchain.pem" "$TLS_DIR/fullchain.pem"
    ln -sfn "$AUTOASSINADO_DIR/privkey.pem" "$TLS_DIR/privkey.pem"
    log "certificado Let's Encrypt ainda não emitido: usando autoassinado temporário"
}

assinatura_certificado() {
    cat "$LE_DIR/fullchain.pem" "$LE_DIR/privkey.pem" 2>/dev/null | md5sum | cut -d' ' -f1
}

vigiar_certificado() {
    set +e
    anterior=$(assinatura_certificado)
    while sleep 60; do
        atual=$(assinatura_certificado)
        if [ "$atual" != "$anterior" ]; then
            escolher_certificado
            if nginx -t -q && nginx -s reload; then
                log "certificado alterado: nginx recarregado"
                anterior="$atual"
            else
                log "falha ao recarregar com o novo certificado; nova tentativa em 60 s"
            fi
        fi
    done
}

mkdir -p "$TLS_DIR" "$AUTOASSINADO_DIR"
gerar_allowlist
escolher_certificado
vigiar_certificado &

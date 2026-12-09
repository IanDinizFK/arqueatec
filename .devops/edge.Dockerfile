# Borda HTTPS (spec 031): termina TLS e roteia o site (443) e o painel (porta própria).
FROM nginx:alpine

RUN apk add --no-cache openssl \
 && rm -f /etc/nginx/conf.d/default.conf \
 && mkdir -p /etc/nginx/edge/tls /etc/nginx/edge/autoassinado /var/www/certbot

COPY .devops/edge/edge.conf.template /etc/nginx/templates/edge.conf.template
COPY .devops/edge/proxy-site.conf /etc/nginx/edge/proxy-site.conf
COPY .devops/edge/proxy-admin.conf /etc/nginx/edge/proxy-admin.conf
COPY .devops/edge/cloudflare-real-ip.conf /etc/nginx/edge/cloudflare-real-ip.conf
COPY .devops/edge/40-edge-preparar.sh /docker-entrypoint.d/40-edge-preparar.sh

# Remove CR caso o checkout tenha sido feito no Windows; o entrypoint só roda scripts executáveis.
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-edge-preparar.sh /etc/nginx/templates/edge.conf.template \
 && chmod 0755 /docker-entrypoint.d/40-edge-preparar.sh

# O envsubst do template só substitui estas variáveis; as do nginx ($host...) ficam intactas.
ENV NGINX_ENVSUBST_FILTER="^(ARQUEATEC_DOMAIN|ADMIN_HTTPS_PORT)"

EXPOSE 80 443 8443

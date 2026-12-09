# ==============================================================================
# Multi-stage Dockerfile do frontend Arqueatec (spec 031)
# Compila site e painel dentro do Docker (a VM não precisa de Node). Dois alvos finais:
#   --target public -> site público (dist/)
#   --target admin  -> painel administrativo (dist-admin/)
# O estágio de build é compartilhado: compilado uma vez e reaproveitado pelos dois.
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

COPY ./frontend/package*.json ./
RUN npm ci --no-audit --no-fund

COPY ./frontend ./
# Gera dist/ (site) e dist-admin/ (painel).
RUN npm run build

# ---------- Site público ----------
FROM nginx:alpine AS public
COPY --from=builder /app/dist /usr/share/nginx/html/
COPY .devops/nginx-react.conf /etc/nginx/conf.d/default.conf
COPY .devops/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
# Gera a configuração pública do frontend a partir do .env da VM ao iniciar o container.
COPY .devops/runtime-config.template.js /etc/nginx/templates/runtime-config.js.template
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

# ---------- Painel administrativo ----------
FROM nginx:alpine AS admin
COPY --from=builder /app/dist-admin /usr/share/nginx/html/
COPY .devops/nginx-admin.conf /etc/nginx/conf.d/default.conf
COPY .devops/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

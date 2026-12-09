# ==============================================================================
# Multi-stage Dockerfile para Arqueatec Frontend
# Não requer Node instalado na VM: o próprio Docker compila o Vite/React
# ==============================================================================

# Estágio 1: Build com Node.js
FROM node:20-alpine AS builder

WORKDIR /app

# Copia dependências primeiro para aproveitar o cache de camadas do Docker
COPY ./frontend/package*.json ./
RUN npm ci

# Copia o restante dos arquivos do frontend e gera a build de produção (dist)
COPY ./frontend ./
RUN npm run build

# Estágio 2: Imagem final leve com Nginx Alpine
FROM nginx:alpine

# Copia os arquivos gerados no build para a pasta pública do Nginx
COPY --from=builder /app/dist /usr/share/nginx/html/

# Copia a configuração SPA do Nginx no mesmo nível
COPY .devops/nginx-react.conf /etc/nginx/conf.d/default.conf
COPY .devops/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf

# Gera a configuração pública do frontend a partir do .env da VM ao iniciar o container.
COPY .devops/runtime-config.template.js /etc/nginx/templates/runtime-config.js.template

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

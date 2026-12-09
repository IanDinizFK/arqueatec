# Usa uma imagem Nginx para servir o frontend
FROM nginx:alpine

# Copia os artefatos compilados da SPA
COPY frontend/dist/ /usr/share/nginx/html/

# Copia o arquivo de configuração do Nginx
COPY .devops/nginx-react.conf /etc/nginx/conf.d/default.conf
COPY .devops/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf

# Gera a configuração pública do frontend a partir do .env da VM ao iniciar o container.
COPY .devops/runtime-config.template.js /etc/nginx/templates/runtime-config.js.template

# Expõe a porta HTTP
EXPOSE 80

# Inicia o Nginx
CMD ["nginx", "-g", "daemon off;"]

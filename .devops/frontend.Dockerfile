# Usa uma imagem Nginx para servir o frontend
FROM nginx:alpine

# CORREÇÃO: A barra no final de './frontend/' copia o CONTEÚDO da pasta,
# e não a pasta em si. Isso colocará o index.html no lugar certo.
COPY ./frontend /usr/share/nginx/html/

# Copia o arquivo de configuração do Nginx
COPY nginx-react.conf /etc/nginx/conf.d/default.conf

# Expõe a porta HTTP
EXPOSE 80

# Inicia o Nginx
CMD ["nginx", "-g", "daemon off;"]

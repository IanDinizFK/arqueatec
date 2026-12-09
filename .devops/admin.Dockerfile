FROM nginx:alpine
COPY frontend/dist-admin/ /usr/share/nginx/html/
COPY .devops/nginx-admin.conf /etc/nginx/conf.d/default.conf
COPY .devops/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

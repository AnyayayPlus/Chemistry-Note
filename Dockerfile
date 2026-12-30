# GitHub Actions builds the site and supplies .vitepress/dist/.
FROM nginx:stable-alpine

COPY .vitepress/dist/ /usr/share/nginx/html/

RUN printf '%s\n' \
    'server {' \
    '    listen 80;' \
    '    server_name _;' \
    '    root /usr/share/nginx/html;' \
    '    index index.html;' \
    '    gzip on;' \
    '    gzip_types text/css application/javascript application/json image/svg+xml;' \
    '    error_page 404 /404.html;' \
    '    location = /pdf-manifest.json {' \
    '        limit_except GET { deny all; }' \
    '        proxy_pass_request_headers off;' \
    '        proxy_pass_request_body off;' \
    '        proxy_set_header Content-Length "";' \
    '        proxy_hide_header Set-Cookie;' \
    '        proxy_pass https://cnb.cool/Seeridia/Chemistry-Note-File/-/git/raw/main/pdf-manifest.json;' \
    '        proxy_ssl_server_name on;' \
    '        proxy_ssl_verify on;' \
    '        proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;' \
    '        proxy_connect_timeout 5s;' \
    '        proxy_read_timeout 10s;' \
    '        add_header Cache-Control "no-store" always;' \
    '    }' \
    '    location / {' \
    '        try_files $uri $uri.html $uri/ =404;' \
    '        add_header Cache-Control "no-cache" always;' \
    '    }' \
    '    location /assets/ {' \
    '        try_files $uri =404;' \
    '        expires 1h;' \
    '    }' \
    '}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

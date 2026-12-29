
# build stage
FROM node:lts-alpine AS build-stage

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

# production stage
FROM nginx:stable-alpine AS production-stage

COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY ./nginx.conf.template /etc/nginx/templates/nginx.conf.template

# Optional: nginx does not start when a variable in the template has not been defined, so these default to empty (disabled).
ENV VITE_KLUIS_API_URL=""
ENV VITE_SCHEDULING_API_URL=""
ENV VITE_WORKFLOW_API_URL=""

EXPOSE 80

CMD ["nginx", "-g", "daemon off;", "-c", "/etc/nginx/conf.d/nginx.conf"]

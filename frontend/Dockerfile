# ---------- Stage 1: build the React app ----------
FROM node:18-alpine AS build

WORKDIR /app

# Build-time argument: the backend URL to bake into the production bundle.
# Passed in from docker-compose.yml or `docker build --build-arg ...`
ARG REACT_APP_API_URL=http://localhost:8000
ENV REACT_APP_API_URL=$REACT_APP_API_URL

COPY package.json ./
RUN npm install

COPY . .
RUN npm run build

# ---------- Stage 2: serve the build with nginx ----------
# Final image only contains the compiled static files + a tiny web server -
# much smaller and more secure than shipping Node + node_modules to production.
FROM nginx:1.27-alpine

COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

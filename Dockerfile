FROM node:24-alpine
WORKDIR /app
COPY public public
COPY server.mjs package.json ./
ENV DATA_DIR=/data
RUN mkdir /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["node","server.mjs"]

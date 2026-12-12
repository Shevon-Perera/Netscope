FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node src/cloud/server.js ./server.mjs
ARG VERSION=development
ENV NETSCOPE_VERSION=$VERSION HOST=0.0.0.0 PORT=8080 NODE_ENV=production
USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:8080/health',{signal:AbortSignal.timeout(2000)}).then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node", "server.mjs"]

FROM node:22-alpine
WORKDIR /app
COPY bot.mjs ./bot.mjs
RUN adduser -D -u 1000 user && chown -R user:user /app
USER user
ENV PORT=7860
EXPOSE 7860
CMD ["node", "./bot.mjs"]

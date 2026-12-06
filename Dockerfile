FROM node:22-alpine

RUN adduser -D -u 1000 user
WORKDIR /app

COPY bot.mjs ./bot.mjs
RUN chown -R user:user /app

USER user
ENV PORT=7860
EXPOSE 7860

CMD ["node", "bot.mjs"]

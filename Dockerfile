FROM node:22-alpine
WORKDIR /app
COPY bot.mjs ./bot.mjs
ENV PORT=7860
EXPOSE 7860
CMD ["node", "./bot.mjs"]
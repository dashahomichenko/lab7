import express from 'express';
import { config } from './config.js';
import { checkDbConnection } from './db.js';

const app = express();

async function start() {
  try {
    await checkDbConnection();
    app.listen(config.port, config.host, () => {
      console.log(`Сервер запущено на http://${config.host}:${config.port}`);
      console.log(`Директорія фото: ${config.cacheDir}`);
    });
  } catch (err) {
    console.error('Не вдалося запустити сервер:', err.message);
    process.exit(1);
  }
}

start();
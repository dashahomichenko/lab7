import express from 'express';
import { config } from './config.js';
import { checkDbConnection } from './db.js';
import { notFoundHandler, errorHandler } from './errors.js';
import formsRouter from './routes/forms.js';
import registerRouter from './routes/register.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(formsRouter);
app.use(registerRouter);

app.use(notFoundHandler);
app.use(errorHandler);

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
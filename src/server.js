import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';
import { config } from './config.js';
import { checkDbConnection } from './db.js';
import { notFoundHandler, errorHandler } from './errors.js';
import formsRouter from './routes/forms.js';
import registerRouter from './routes/register.js';
import photoRouter from './routes/photo.js';
import inventoryRouter from './routes/inventory.js';

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const swaggerDoc = yaml.load(fs.readFileSync(path.resolve('docs/openapi.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));

app.use(formsRouter);
app.use(registerRouter);
app.use(photoRouter);
app.use(inventoryRouter);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await checkDbConnection();
    app.listen(config.port, config.host, () => {
      console.log(`Сервер запущено на http://${config.host}:${config.port}`);
      console.log(`Документація Swagger UI: http://${config.host}:${config.port}/docs`);
      console.log(`Директорія фото: ${config.cacheDir}`);
    });
  } catch (err) {
    console.error('Не вдалося запустити сервер:', err.message);
    process.exit(1);
  }
}

start();
import 'dotenv/config';
import { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';

const program = new Command();

program
  .name('inventory-service')
  .description('Сервіс інвентаризації речей')
  .helpOption('--help', 'Показати довідку')
  .requiredOption('-h, --host <host>', 'Адреса сервера (обовʼязковий параметр)')
  .requiredOption('-p, --port <port>', 'Порт сервера (обовʼязковий параметр)')
  .requiredOption('-c, --cache <path>', 'Директорія для збереження фото (обовʼязковий параметр)');

program.parse(process.argv);
const opts = program.opts();

const port = Number(opts.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Помилка: параметр --port має бути цілим числом від 1 до 65535.');
  process.exit(1);
}

const cacheDir = path.resolve(opts.cache);
if (!fs.existsSync(cacheDir)) {
  fs.mkdirSync(cacheDir, { recursive: true });
  console.log(`Створено директорію для фото: ${cacheDir}`);
}

export const config = {
  host: opts.host,
  port,
  cacheDir,
};
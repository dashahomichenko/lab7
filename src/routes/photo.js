import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { pool } from '../db.js';
import { upload, detectImageMime, safeUnlink } from '../upload.js';
import { parseId, formatItem, sendError, methodNotAllowed } from '../errors.js';

const router = Router();

router.get('/inventory/:id/photo', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return sendError(res, 400, 'INVALID_ID', 'Ідентифікатор має бути цілим додатним числом');
  }

  const { rows } = await pool.query(
    'SELECT photo_filename, photo_mimetype FROM items WHERE id = $1',
    [id]
  );
  if (rows.length === 0) {
    return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
  }

  const { photo_filename: filename, photo_mimetype: mimetype } = rows[0];
  if (!filename) {
    return sendError(res, 404, 'PHOTO_NOT_FOUND', `Для речі з id=${id} фото ще не завантажено`);
  }

  const absPath = path.resolve(config.cacheDir, filename);
  try {
    await fs.access(absPath);
  } catch {
    return sendError(res, 404, 'PHOTO_FILE_MISSING', 'Файл фото відсутній на диску');
  }

  res.set('Content-Type', mimetype || 'application/octet-stream');
  res.set('Content-Disposition', 'inline');
  return res.sendFile(absPath);
});

router.put('/inventory/:id/photo', upload.single('photo'), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    if (req.file) await safeUnlink(req.file.path);
    return sendError(res, 400, 'INVALID_ID', 'Ідентифікатор має бути цілим додатним числом');
  }

  if (!req.file) {
    return sendError(res, 400, 'PHOTO_REQUIRED', 'Необхідно передати файл у полі photo');
  }

  const detectedMime = await detectImageMime(req.file.path);
  if (!detectedMime) {
    await safeUnlink(req.file.path);
    return sendError(res, 400, 'INVALID_FILE_CONTENT', 'Завантажений файл не є коректним зображенням');
  }

  try {
    const existing = await pool.query('SELECT photo_filename FROM items WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      await safeUnlink(req.file.path);
      return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
    }

    const oldFilename = existing.rows[0].photo_filename;

    const { rows } = await pool.query(
      `UPDATE items
       SET photo_filename = $1, photo_mimetype = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [req.file.filename, detectedMime, id]
    );

    if (oldFilename) {
      await safeUnlink(path.resolve(config.cacheDir, oldFilename));
    }

    return res.status(200).json(formatItem(rows[0], req, true));
  } catch (err) {
    await safeUnlink(req.file.path);
    throw err;
  }
});

router.all('/inventory/:id/photo', methodNotAllowed(['GET', 'PUT']));

export default router;
import { Router } from 'express';
import path from 'node:path';
import { config } from '../config.js';
import { pool } from '../db.js';
import { safeUnlink } from '../upload.js';
import { parseId, formatItem, sendError, methodNotAllowed } from '../errors.js';

const router = Router();

router.get('/inventory', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM items ORDER BY id ASC');
  return res.status(200).json(rows.map((row) => formatItem(row, req, true)));
});
router.all('/inventory', methodNotAllowed(['GET']));

router.get('/inventory/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return sendError(res, 400, 'INVALID_ID', 'Ідентифікатор має бути цілим додатним числом');
  }

  const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (rows.length === 0) {
    return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
  }

  return res.status(200).json(formatItem(rows[0], req, true));
});

router.patch('/inventory/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return sendError(res, 400, 'INVALID_ID', 'Ідентифікатор має бути цілим додатним числом');
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendError(res, 400, 'INVALID_BODY', 'Тіло запиту має бути JSON-обʼєктом');
  }

  const hasName = Object.prototype.hasOwnProperty.call(body, 'name');
  const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');

  if (!hasName && !hasDescription) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Потрібно передати хоча б одне поле: name або description');
  }

  let newName;
  if (hasName) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Поле name має бути непорожнім рядком');
    }
    newName = body.name.trim();
  }

  let newDescription;
  if (hasDescription) {
    if (typeof body.description !== 'string') {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Поле description має бути рядком');
    }
    newDescription = body.description.trim();
  }

  const existing = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
  }

  const current = existing.rows[0];
  const { rows } = await pool.query(
    `UPDATE items
     SET name = $1, description = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [
      hasName ? newName : current.name,
      hasDescription ? newDescription : current.description,
      id,
    ]
  );

  return res.status(200).json(formatItem(rows[0], req, true));
});

router.delete('/inventory/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return sendError(res, 400, 'INVALID_ID', 'Ідентифікатор має бути цілим додатним числом');
  }

  const { rows } = await pool.query(
    'DELETE FROM items WHERE id = $1 RETURNING photo_filename',
    [id]
  );
  if (rows.length === 0) {
    return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
  }

  if (rows[0].photo_filename) {
    await safeUnlink(path.resolve(config.cacheDir, rows[0].photo_filename));
  }

  return res.status(204).send();
});

router.all('/inventory/:id', methodNotAllowed(['GET', 'PATCH', 'DELETE']));

export default router;
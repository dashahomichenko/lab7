import { Router } from 'express';
import path from 'node:path';
import { pool } from '../db.js';
import { parseId, formatItem, sendError, methodNotAllowed } from '../errors.js';

const router = Router();

router.get('/RegisterForm.html', (_req, res) => {
  res.sendFile(path.resolve('public/RegisterForm.html'));
});
router.all('/RegisterForm.html', methodNotAllowed(['GET']));

router.get('/SearchForm.html', (_req, res) => {
  res.sendFile(path.resolve('public/SearchForm.html'));
});
router.all('/SearchForm.html', methodNotAllowed(['GET']));

router.post('/search', async (req, res) => {
  const id = parseId(req.body?.id);
  if (!id) {
    return sendError(res, 400, 'INVALID_ID', 'Поле id є обовʼязковим і має бути цілим додатним числом');
  }

  const { rows } = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (rows.length === 0) {
    return sendError(res, 404, 'ITEM_NOT_FOUND', `Річ з id=${id} не знайдено`);
  }

  const rawFlag = req.body?.includePhoto;
  const includePhoto = rawFlag === 'on' || rawFlag === 'true' || rawFlag === true;

  return res.status(200).json(formatItem(rows[0], req, includePhoto));
});
router.all('/search', methodNotAllowed(['POST']));

export default router;
import { Router } from 'express';
import path from 'node:path';
import { methodNotAllowed } from '../errors.js';

const router = Router();

router.get('/RegisterForm.html', (_req, res) => {
  res.sendFile(path.resolve('public/RegisterForm.html'));
});
router.all('/RegisterForm.html', methodNotAllowed(['GET']));

router.get('/SearchForm.html', (_req, res) => {
  res.sendFile(path.resolve('public/SearchForm.html'));
});
router.all('/SearchForm.html', methodNotAllowed(['GET']));

export default router;
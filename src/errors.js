import multer from 'multer';

export function sendError(res, status, code, message) {
  return res.status(status).json({
    error: { code, message },
  });
}

export function parseId(raw) {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function formatItem(row, req, includePhoto = true) {
  const item = {
    id: row.id,
    name: row.name,
    description: row.description,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
  if (includePhoto) {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    item.photo_url = row.photo_filename ? `${baseUrl}/inventory/${row.id}/photo` : null;
  }
  return item;
}

export function methodNotAllowed(allowedMethods) {
  return (req, res) => {
    res.set('Allow', allowedMethods.join(', '));
    return sendError(
      res,
      405,
      'METHOD_NOT_ALLOWED',
      `Метод ${req.method} не підтримується для ${req.path}. Дозволені: ${allowedMethods.join(', ')}`
    );
  };
}

export function notFoundHandler(req, res) {
  return sendError(res, 404, 'ROUTE_NOT_FOUND', `Маршрут ${req.method} ${req.path} не знайдено`);
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    return sendError(res, 400, 'UPLOAD_ERROR', `Помилка завантаження файлу: ${err.message}`);
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, 400, 'INVALID_JSON', 'Некоректний синтаксис JSON у тілі запиту');
  }
  if (err.statusCode) {
    return sendError(res, err.statusCode, err.code || 'BAD_REQUEST', err.message);
  }
  console.error('Внутрішня помилка сервера:', err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
}
'use strict';

function notFound(req, res) {
  const message = `The requested resource "${req.originalUrl}" was not found.`;

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: 'NotFound',
      message,
    });
  }

  return res.status(404).render('error', {
    title: '404 — Page Not Found',
    status: 404,
    errorName: 'Not Found',
    message,
    details: [],
  });
}

module.exports = notFound;

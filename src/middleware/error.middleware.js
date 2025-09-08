// src/middleware/error.middleware.js
function errorMiddleware(err, req, res, next) {
  console.error(err.stack);
  res.status(500).send('Something broke!');
}

module.exports = errorMiddleware;

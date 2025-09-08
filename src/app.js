// src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const shortUrlsRouter = require('./api/routes/shorturls');
const errorMiddleware = require('./middleware/error.middleware');
const evalLoggingMiddleware = require('./middleware/eval-logging.middleware');

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(evalLoggingMiddleware);

app.use('/', shortUrlsRouter);

app.use(errorMiddleware);

module.exports = app;

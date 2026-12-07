const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { PAYMENT_ROUTE_PATHS } = require('./constants/paymentConstants');

const BODY_LIMIT = '1mb';
const PAYMENT_WEBHOOK_PATH = `${env.apiPrefix}${PAYMENT_ROUTE_PATHS.BASE}${PAYMENT_ROUTE_PATHS.WEBHOOK}`;

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

if (!env.isProduction) {
  app.use(morgan('dev'));
}

// Webhook signatures are computed over the exact bytes Razorpay sent, so that route keeps its raw body.
// The JSON parser below skips a body that has already been read.
app.use(PAYMENT_WEBHOOK_PATH, express.raw({ type: '*/*', limit: BODY_LIMIT }));
app.use(express.json({ limit: BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.send(`<h1>Codivia Platform API</h1><p>Health check at <a href="${env.apiPrefix}/health">${env.apiPrefix}/health</a></p>`);
});

app.use(env.apiPrefix, apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

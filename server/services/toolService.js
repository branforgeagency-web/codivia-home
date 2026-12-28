const env = require('../config/env');

// Tells the Codivia tool about sign-ups and payments. It sends the emails and unlocks the charts, once
// per account / payment, so a repeat is harmless. If it can't be reached, a purchase is still picked up
// the next time the student opens Codivia.

const RETRY_DELAYS_MS = [2000, 15000];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms).unref());

const isConfigured = () => Boolean(env.tool.apiUrl && env.tool.apiKey);

const post = async (path, body) => {
  const response = await fetch(`${env.tool.apiUrl}${path}`, {
    method: 'POST',
    headers: { 'x-api-key': env.tool.apiKey, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(env.tool.timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
};

// Never throws and is not awaited by callers: the sign-up or payment must not wait for it.
const notify = async (event, userId, body = {}) => {
  if (!isConfigured()) return false;
  const path = `/website/users/${userId}/${event}`;
  for (let attempt = 0; ; attempt += 1) {
    try {
      await post(path, body);
      return true;
    } catch (error) {
      if (attempt >= RETRY_DELAYS_MS.length) {
        console.error(`[Tool] ${event} was not delivered: ${error.message}`);
        return false;
      }
      await wait(RETRY_DELAYS_MS[attempt]);
    }
  }
};

module.exports = {
  // The password as typed, for the welcome email. Never stored or logged; use https between the servers.
  notifySignUp: (userId, password) => notify('welcome', userId, { password }),
  notifyPurchases: (userId) => notify('purchases', userId),
  notifyPaymentFailed: (userId, orderId) => notify('payment-failed', userId, { orderId }),
};

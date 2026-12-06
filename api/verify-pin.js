import {
  methodNotAllowed,
  parseJsonBody,
  sendJson,
  verifySecretPin,
} from './_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const type = body.type === 'admin' ? 'admin' : 'wedding';
  const expectedPin =
    type === 'admin' ? process.env.ADMIN_PIN : process.env.WEDDING_PIN;

  if (!expectedPin) {
    return sendJson(res, 500, {
      error: `Server configuration error: ${
        type === 'admin' ? 'ADMIN_PIN' : 'WEDDING_PIN'
      } is not set.`,
    });
  }

  const isValid = verifySecretPin(body.pin, expectedPin);
  if (!isValid) {
    return sendJson(res, 401, {
      valid: false,
      error:
        type === 'admin'
          ? 'Incorrect Admin PIN.'
          : 'Incorrect 4-digit Wedding PIN.',
    });
  }

  return sendJson(res, 200, { valid: true });
}

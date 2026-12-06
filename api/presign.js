import crypto from 'node:crypto';
import { createSignedUploadPayload } from './_lib/cloudinary.js';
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

  try {
    const expectedPin = process.env.WEDDING_PIN;
    if (!expectedPin) {
      return sendJson(res, 500, {
        error: 'Server configuration error: WEDDING_PIN is not set.',
      });
    }

    let body;
    try {
      body = await parseJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON request body.' });
    }

    const candidatePin =
      body.weddingPin ?? body.pin ?? req.headers['x-wedding-pin'];

    if (!verifySecretPin(candidatePin, expectedPin)) {
      return sendJson(res, 401, { error: 'Invalid 4-digit Wedding PIN.' });
    }

    const uuid = crypto.randomUUID();
    const thumb = createSignedUploadPayload({
      folder: 'wedding-photos/thumbs',
      publicId: uuid,
    });
    const full = createSignedUploadPayload({
      folder: 'wedding-photos/full',
      publicId: uuid,
    });

    return sendJson(res, 200, {
      thumb,
      full,
    });
  } catch (err) {
    console.error('[api/presign] error:', err);
    return sendJson(res, 500, {
      error: err.message || 'Failed to generate upload signature.',
    });
  }
}

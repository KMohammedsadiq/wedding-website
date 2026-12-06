import mongoose from 'mongoose';
import { connectDB } from '../_lib/db.js';
import { Photo } from '../_lib/models/Photo.js';
import { deleteCloudinaryImage } from '../_lib/cloudinary.js';
import {
  getQueryParams,
  methodNotAllowed,
  parseJsonBody,
  sendJson,
  verifySecretPin,
} from '../_lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return methodNotAllowed(res, ['DELETE']);
  }

  try {
    const expectedAdminPin = process.env.ADMIN_PIN;
    if (!expectedAdminPin) {
      return sendJson(res, 500, {
        error: 'Server configuration error: ADMIN_PIN is not set.',
      });
    }

    let body = {};
    try {
      body = await parseJsonBody(req);
    } catch {
      body = {};
    }

    const candidatePin =
      req.headers['x-admin-pin'] ?? body.adminPin ?? body.pin;

    if (!verifySecretPin(candidatePin, expectedAdminPin)) {
      return sendJson(res, 401, { error: 'Invalid Admin PIN.' });
    }

    const query = getQueryParams(req);
    let photoId = query.id;
    if (!photoId && req.url) {
      const cleanPath = req.url.split('?')[0];
      photoId = cleanPath.split('/').filter(Boolean).pop();
    }

    if (!photoId || !mongoose.Types.ObjectId.isValid(photoId)) {
      return sendJson(res, 400, { error: 'Invalid photo ID.' });
    }

    await connectDB();

    const photo = await Photo.findById(photoId);
    if (!photo) {
      return sendJson(res, 404, { error: 'Photo not found.' });
    }

    await Promise.all([
      deleteCloudinaryImage(photo.thumbKey),
      deleteCloudinaryImage(photo.fullKey),
    ]);

    await Photo.findByIdAndDelete(photoId);

    return sendJson(res, 200, {
      deleted: true,
      id: photoId,
    });
  } catch (err) {
    console.error('[api/photos/[id] DELETE] error:', err);
    return sendJson(res, 500, {
      error: err.message || 'Failed to delete photo.',
    });
  }
}

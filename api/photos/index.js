import { connectDB } from '../_lib/db.js';
import { Photo } from '../_lib/models/Photo.js';
import {
  getQueryParams,
  methodNotAllowed,
  parseJsonBody,
  sendJson,
  verifySecretPin,
} from '../_lib/http.js';

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return handleGetPhotos(req, res);
  }
  if (req.method === 'POST') {
    return handleCreatePhoto(req, res);
  }
  return methodNotAllowed(res, ['GET', 'POST']);
}

async function handleGetPhotos(req, res) {
  try {
    await connectDB();

    const query = getQueryParams(req);
    const sinceParam = typeof query.since === 'string' ? query.since.trim() : '';

    if (sinceParam) {
      const sinceDate = new Date(sinceParam);
      if (Number.isNaN(sinceDate.getTime())) {
        return sendJson(res, 400, {
          error: 'Invalid "since" timestamp. Expected an ISO-8601 date string.',
        });
      }

      const newPhotos = await Photo.find({ createdAt: { $gt: sinceDate } })
        .sort({ createdAt: -1 })
        .limit(MAX_LIMIT)
        .lean();

      return sendJson(res, 200, {
        photos: newPhotos,
        serverTime: new Date().toISOString(),
      });
    }

    const parsedPage = Number.parseInt(query.page, 10);
    const parsedLimit = Number.parseInt(query.limit, 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const skip = (page - 1) * limit;

    const [photos, total] = await Promise.all([
      Photo.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Photo.countDocuments({}),
    ]);

    return sendJson(res, 200, {
      photos,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + photos.length < total,
      },
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[api/photos GET] error:', err);
    return sendJson(res, 500, {
      error: 'Unable to fetch photos right now.',
    });
  }
}

async function handleCreatePhoto(req, res) {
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

    const { thumbUrl, fullUrl, thumbKey, fullKey } = body;
    if (!thumbUrl || !fullUrl || !thumbKey || !fullKey) {
      return sendJson(res, 400, {
        error: 'thumbUrl, fullUrl, thumbKey, and fullKey are all required.',
      });
    }

    if (
      typeof thumbKey !== 'string' ||
      typeof fullKey !== 'string' ||
      !thumbKey.startsWith('wedding-photos/thumbs/') ||
      !fullKey.startsWith('wedding-photos/full/')
    ) {
      return sendJson(res, 400, {
        error: 'Invalid storage key format.',
      });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (cloudName) {
      const expectedPrefix = `https://res.cloudinary.com/${cloudName}/`;
      if (
        !String(thumbUrl).startsWith(expectedPrefix) ||
        !String(fullUrl).startsWith(expectedPrefix)
      ) {
        return sendJson(res, 400, {
          error: 'Invalid Cloudinary asset URL.',
        });
      }
    }

    const guestName =
      typeof body.guestName === 'string' && body.guestName.trim()
        ? body.guestName.trim().slice(0, 80)
        : 'Wedding Guest';

    const caption =
      typeof body.caption === 'string' ? body.caption.trim().slice(0, 280) : '';

    await connectDB();

    const photo = await Photo.create({
      thumbUrl: String(thumbUrl).trim(),
      fullUrl: String(fullUrl).trim(),
      thumbKey: thumbKey.trim(),
      fullKey: fullKey.trim(),
      guestName,
      caption,
    });

    return sendJson(res, 201, { photo });
  } catch (err) {
    console.error('[api/photos POST] error:', err);
    return sendJson(res, 500, {
      error: 'Failed to save photo metadata.',
    });
  }
}

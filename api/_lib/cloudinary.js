import crypto from 'node:crypto';

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Missing one or more Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

/**
 * Generates a Cloudinary SHA-1 signature for sorted parameters.
 */
export function signCloudinaryParams(params, apiSecret) {
  const sortedQuery = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${sortedQuery}${apiSecret}`)
    .digest('hex');
}

export function createSignedUploadPayload({ folder, publicId }) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };

  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    key: `${folder}/${publicId}`,
    fields: {
      api_key: apiKey,
      timestamp: String(timestamp),
      folder,
      public_id: publicId,
      signature,
    },
  };
}

export async function deleteCloudinaryImage(publicId) {
  if (!publicId) return;

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    invalidate: 'true',
    public_id: publicId,
    timestamp,
  };

  const signature = signCloudinaryParams(paramsToSign, apiSecret);

  const body = new URLSearchParams({
    public_id: publicId,
    invalidate: 'true',
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok || (data.result !== 'ok' && data.result !== 'not found')) {
    throw new Error(
      data?.error?.message || `Failed to delete Cloudinary asset (${publicId}).`
    );
  }
}

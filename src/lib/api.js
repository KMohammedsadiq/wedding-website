async function readJsonResponse(response) {
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected server response.' };
  }

  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function verifyPin(type, pin) {
  const response = await fetch('/api/verify-pin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, pin }),
  });
  return readJsonResponse(response);
}

export async function fetchPhotos({ page = 1, limit = 30, since = '' } = {}) {
  const params = new URLSearchParams();
  if (since) {
    params.set('since', since);
  } else {
    params.set('page', String(page));
    params.set('limit', String(limit));
  }

  const response = await fetch(`/api/photos?${params.toString()}`, {
    cache: 'no-store',
  });
  return readJsonResponse(response);
}

export async function requestPresignedUrls(weddingPin) {
  const response = await fetch('/api/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weddingPin }),
  });
  return readJsonResponse(response);
}

export function uploadFileToCloudinary(uploadUrl, fields, file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      formData.append(key, value);
    }
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(event.loaded, event.total);
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && data.secure_url && data.public_id) {
        resolve({
          url: data.secure_url,
          key: data.public_id,
        });
      } else {
        reject(
          new Error(
            data?.error?.message || `Storage upload failed (${xhr.status})`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error uploading photo to Cloudinary.'));
    };

    xhr.send(formData);
  });
}

export async function savePhotoMetadata({
  weddingPin,
  thumbUrl,
  fullUrl,
  thumbKey,
  fullKey,
  guestName,
  caption,
}) {
  const response = await fetch('/api/photos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      weddingPin,
      thumbUrl,
      fullUrl,
      thumbKey,
      fullKey,
      guestName,
      caption,
    }),
  });
  return readJsonResponse(response);
}

export async function deletePhoto(id, adminPin) {
  const response = await fetch(`/api/photos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'x-admin-pin': adminPin,
    },
  });
  return readJsonResponse(response);
}

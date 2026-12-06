# Live Wedding Photo Sharing

A full-stack, mobile-first Live Wedding Photo Sharing web application built with React (Vite), Tailwind CSS, Node.js Vercel Serverless Functions, MongoDB Atlas, and **Cloudinary** direct-to-cloud uploads (no credit/debit card required on Cloudinary's free tier).

## Features

- **Instant Camera Capture (`/upload`):** Prominent native camera capture (`capture="environment"`) plus multi-select gallery upload, guest name memory (`localStorage`), captions, and 4-digit Wedding PIN gate.
- **Client-Side Dual Compression:** Compresses each image in-browser into a lightweight **500px WebP thumbnail (~40–60 KB)** and a **2048px JPEG full image (< 1.5 MB)** before upload.
- **Direct-to-Cloudinary Signed Upload:** Requests short-lived SHA-1 upload signatures from `/api/presign` and uploads directly from the guest's phone to Cloudinary with live progress bars (no CORS setup needed).
- **Live Public Gallery (`/`):** Responsive masonry grid displaying thumbnails with skeleton loaders, 10-second live auto-refresh (`GET /api/photos?since=...`), and a full-resolution Lightbox modal with swipe/arrow navigation and Download button.
- **Printable Venue QR Code (`/qr`):** Generates a clean, printable table-tent card pointing to `/upload`.
- **Admin Moderation (`/admin`):** Protected by `ADMIN_PIN`; permanently deletes photos from both Cloudinary (`destroy`) and MongoDB.

## Folder Structure

```text
├── api/
│   ├── _lib/
│   │   ├── models/
│   │   │   └── Photo.js       # Mongoose Photo schema
│   │   ├── cloudinary.js      # Cloudinary SHA-1 upload signer & delete helper
│   │   ├── db.js              # Global-cached MongoDB Atlas connection
│   │   └── http.js            # JSON parsing, PIN verification, response helpers
│   ├── photos/
│   │   ├── [id].js            # DELETE /api/photos/:id (Cloudinary + MongoDB cleanup)
│   │   └── index.js           # GET /api/photos (paginated / ?since=) & POST /api/photos
│   ├── presign.js             # POST /api/presign
│   └── verify-pin.js          # POST /api/verify-pin
├── src/
│   ├── components/
│   │   ├── Layout.jsx         # Header + sticky mobile-first bottom navigation
│   │   ├── LightboxModal.jsx  # Full-res modal with swipe, keyboard & download
│   │   └── PinGate.jsx        # Reusable PIN entry gate
│   ├── context/
│   │   └── ToastContext.jsx   # Toast notifications
│   ├── lib/
│   │   ├── api.js             # Frontend API & XHR Cloudinary upload client
│   │   ├── imageCompression.js# Dual WebP + JPEG browser compression
│   │   └── storage.js         # localStorage / sessionStorage helpers
│   ├── pages/
│   │   ├── AdminPage.jsx      # /admin moderation view
│   │   ├── GalleryPage.jsx    # / live masonry gallery
│   │   ├── QrPage.jsx         # /qr printable venue QR card
│   │   └── UploadPage.jsx     # /upload camera & gallery uploader
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── dev-server.mjs             # Local API server for development
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

---

## Step 1: Configure MongoDB Atlas

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas) (no card required).
2. Create a database user with read/write access and copy the connection string (`MONGODB_URI`).
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Vercel serverless functions can connect.

---

## Step 2: Configure Cloudinary (No Card Required)

1. Sign up for a free account at [Cloudinary](https://cloudinary.com/users/register_free) (no debit/credit card required; includes 25 free monthly credits).
2. On the **Cloudinary Console Home / Dashboard**, copy these 3 values:
   - **Cloud Name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** (click the eye icon to reveal) → `CLOUDINARY_API_SECRET`
3. No CORS configuration is required — Cloudinary allows direct signed browser uploads out of the box.

---

## Step 3: Local Development

1. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the local API server and Vite dev server in two terminals:
   ```bash
   # Terminal 1 (API routes on :3001)
   npm run dev:api

   # Terminal 2 (Vite frontend on :5173, proxies /api -> :3001)
   npm run dev
   ```

---

## Step 4: Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add all environment variables from `.env.example` in **Project Settings → Environment Variables**:
   - `MONGODB_URI`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `WEDDING_PIN`
   - `ADMIN_PIN`
   - *(Optional)* `VITE_WEDDING_TITLE` and `VITE_WEDDING_SUBTITLE`
4. Click **Deploy**, then visit `/qr` on your live site to print table cards for your guests!

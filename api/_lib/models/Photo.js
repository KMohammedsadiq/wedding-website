import mongoose from 'mongoose';

const PhotoSchema = new mongoose.Schema(
  {
    thumbUrl: {
      type: String,
      required: true,
      trim: true,
    },
    fullUrl: {
      type: String,
      required: true,
      trim: true,
    },
    thumbKey: {
      type: String,
      required: true,
      trim: true,
    },
    fullKey: {
      type: String,
      required: true,
      trim: true,
    },
    guestName: {
      type: String,
      default: 'Wedding Guest',
      trim: true,
      maxlength: 80,
    },
    caption: {
      type: String,
      default: '',
      trim: true,
      maxlength: 280,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

PhotoSchema.index({ createdAt: -1 });

export const Photo =
  mongoose.models.Photo || mongoose.model('Photo', PhotoSchema);

import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: 'text' },
    description: { type: String },
    price: { type: Number, required: true },
    unit: { type: String, default: 'kg' },
    stock: { type: Number, default: 0 },
    category: { type: String, index: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    images: [{ type: String }],
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model('Product', productSchema);

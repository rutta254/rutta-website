// src/app/admin/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export type AdminSlideConfig = {
  platform: 'tiktok' | 'instagram';
  mediaType: 'animation' | 'image' | 'video';
  videoUrl: string;
  imageUrl: string;
};

export type CloudMoreSlidesState = {
  tiktok: AdminSlideConfig;
  instagram: AdminSlideConfig;
};

export type AdminCloudMoreProduct = {
  id: string;
  title: string;
  price: number;
  category: 'Apparel' | 'Consignments' | 'Accessories' | string;
  subCategory?: string | null;
  description: string;
  imageUrl?: string | null;
  itemsRemaining: number;
  minOrder?: string | null;
};

export type AdminCloudMoreOrder = {
  id: string;
  orderCode: string;
  productId: string;
  productTitle: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  buyerName: string;
  buyerContact: string;
  notes?: string | null;
  status: string;
  createdAt: string;
};

const DEFAULT_SLIDES_STATE: CloudMoreSlidesState = {
  tiktok: { platform: 'tiktok', mediaType: 'animation', videoUrl: '', imageUrl: '' },
  instagram: { platform: 'instagram', mediaType: 'animation', videoUrl: '', imageUrl: '' },
};

const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB safe limit for data URLs

export default function AdminOverview() {
  // 9:16 Slides state
  const [slides, setSlides] = useState<CloudMoreSlidesState>(DEFAULT_SLIDES_STATE);
  const [statusMessage, setStatusMessage] = useState('');
  const [slideError, setSlideError] = useState('');
  const [savingPlatform, setSavingPlatform] = useState<'tiktok' | 'instagram' | null>(null);

  // CloudMore Products & Orders state
  const [products, setProducts] = useState<AdminCloudMoreProduct[]>([]);
  const [orders, setOrders] = useState<AdminCloudMoreOrder[]>([]);
  const [storeMessage, setStoreMessage] = useState('');
  const [storeError, setStoreError] = useState('');
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // New Product form state
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<'Apparel' | 'Consignments' | 'Accessories'>('Apparel');
  const [subCategory, setSubCategory] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [itemsRemaining, setItemsRemaining] = useState('10');
  const [minOrder, setMinOrder] = useState('1 pc');

  // Inline product edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editItemsRemaining, setEditItemsRemaining] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSubCategory, setEditSubCategory] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');

  const loadStoreData = async () => {
    try {
      const [prodRes, ordRes] = await Promise.all([
        fetch('/api/cloudmore/products', { cache: 'no-store' }),
        fetch('/api/cloudmore/orders', { cache: 'no-store' }),
      ]);

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        if (Array.isArray(prodData?.products)) {
          setProducts(prodData.products);
        }
      } else {
        const errData = await prodRes.json().catch(() => ({}));
        setStoreError(
          errData?.error || `Products fetch returned HTTP ${prodRes.status}.`
        );
      }

      if (ordRes.ok) {
        const ordData = await ordRes.json();
        if (Array.isArray(ordData?.orders)) {
          setOrders(ordData.orders);
        }
      }
    } catch (err) {
      setStoreError(
        err instanceof Error ? `Network error: ${err.message}` : 'Network error loading store data.'
      );
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/cloudmore/slides', { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Slides load failed (HTTP ${res.status})`);
        }
        return data;
      })
      .then((data) => {
        if (!active || !data?.slides) return;
        setSlides({
          tiktok: { ...DEFAULT_SLIDES_STATE.tiktok, ...data.slides.tiktok },
          instagram: { ...DEFAULT_SLIDES_STATE.instagram, ...data.slides.instagram },
        });
      })
      .catch((err) => {
        if (active) {
          setSlideError(err instanceof Error ? err.message : 'Failed to load slides.');
        }
      });

    if (active) {
      loadStoreData();
    }

    return () => {
      active = false;
    };
  }, []);

  const updateSlideState = (
    platform: 'tiktok' | 'instagram',
    patch: Partial<AdminSlideConfig>
  ) => {
    setSlides((prev) => ({
      ...prev,
      [platform]: {
        ...prev[platform],
        ...patch,
      },
    }));
  };

  const handleFileUpload = async (
    platform: 'tiktok' | 'instagram',
    file: File | undefined
  ) => {
    if (!file) return;
    setSavingPlatform(platform);
    setStatusMessage('');
    setSlideError('');

    try {
      const formData = new FormData();
      formData.append('platform', platform);
      formData.append('file', file);
      formData.append('videoUrl', slides[platform].videoUrl);
      formData.append('imageUrl', slides[platform].imageUrl);

      const res = await fetch('/api/cloudmore/slides', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSlideError(
          data?.error || `Upload failed (HTTP ${res.status}). Check admin login and Cloudinary env vars.`
        );
        return;
      }

      updateSlideState(platform, {
        mediaType: data.slide.mediaType,
        videoUrl: data.slide.videoUrl || '',
        imageUrl: data.slide.imageUrl || '',
      });
      setStatusMessage(
        `Uploaded and saved ${platform === 'tiktok' ? 'TikTok' : 'Instagram'} media (${file.name}).`
      );
    } catch (err) {
      setSlideError(
        err instanceof Error ? `Upload error: ${err.message}` : 'Network error while uploading media.'
      );
    } finally {
      setSavingPlatform(null);
    }
  };

  const handleSaveUrls = async (platform: 'tiktok' | 'instagram') => {
    setSavingPlatform(platform);
    setStatusMessage('');
    setSlideError('');

    try {
      const current = slides[platform];
      const res = await fetch('/api/cloudmore/slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          mediaType: current.mediaType,
          videoUrl: current.videoUrl,
          imageUrl: current.imageUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSlideError(data?.error || `Failed to save slide settings (HTTP ${res.status}).`);
        return;
      }

      updateSlideState(platform, {
        mediaType: data.slide.mediaType,
        videoUrl: data.slide.videoUrl || '',
        imageUrl: data.slide.imageUrl || '',
      });
      setStatusMessage(
        `Saved ${platform === 'tiktok' ? 'TikTok' : 'Instagram'} slide settings.`
      );
    } catch (err) {
      setSlideError(
        err instanceof Error ? `Save error: ${err.message}` : 'Network error while saving settings.'
      );
    } finally {
      setSavingPlatform(null);
    }
  };

  const handleResetAnimation = async (platform: 'tiktok' | 'instagram') => {
    setSavingPlatform(platform);
    setStatusMessage('');
    setSlideError('');

    try {
      const res = await fetch('/api/cloudmore/slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          mediaType: 'animation',
          videoUrl: '',
          imageUrl: '',
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setSlideError(data?.error || `Failed to reset animation (HTTP ${res.status}).`);
        return;
      }

      updateSlideState(platform, {
        mediaType: 'animation',
        videoUrl: '',
        imageUrl: '',
      });
      setStatusMessage(
        `Reset ${platform === 'tiktok' ? 'TikTok' : 'Instagram'} to motion animation.`
      );
    } catch (err) {
      setSlideError(
        err instanceof Error ? `Reset error: ${err.message}` : 'Network error while resetting slide.'
      );
    } finally {
      setSavingPlatform(null);
    }
  };

  const handleProductImageFile = (
    file: File | undefined,
    onSuccessUrl: (url: string) => void
  ) => {
    if (!file) return;
    setStoreError('');

    if (!file.type.startsWith('image/')) {
      setStoreError('Please choose a valid image file (PNG, JPG, WebP) or paste an image URL.');
      return;
    }

    if (file.size > MAX_INLINE_IMAGE_BYTES) {
      setStoreError(
        `Image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Keep inline demo images under 2 MB or paste a hosted image URL.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setStoreError('Could not read the selected image file.');
    };
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSuccessUrl(reader.result);
        setStoreMessage(`Loaded demo image "${file.name}". Click "Upload & Publish Product" to save.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProduct(true);
    setStoreMessage('');
    setStoreError('');

    try {
      const res = await fetch('/api/cloudmore/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          price: Number(price),
          category,
          subCategory: subCategory.trim() || null,
          description,
          imageUrl: imageUrl.trim(),
          itemsRemaining: Number(itemsRemaining),
          minOrder: minOrder.trim() || '1 pc',
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStoreError(
          data?.error || `Could not create product (HTTP ${res.status}). Make sure you are signed in as admin.`
        );
        return;
      }

      setProducts((prev) => [data.product, ...prev]);
      setTitle('');
      setPrice('');
      setSubCategory('');
      setDescription('');
      setImageUrl('');
      setItemsRemaining('10');
      setMinOrder('1 pc');
      setStoreMessage(`Published "${data.product.title}" to CloudMore store.`);
    } catch (err) {
      setStoreError(
        err instanceof Error ? `Create error: ${err.message}` : 'Network error while creating product.'
      );
    } finally {
      setSubmittingProduct(false);
    }
  };

  const startEditingProduct = (prod: AdminCloudMoreProduct) => {
    setEditingId(prod.id);
    setEditPrice(String(prod.price));
    setEditItemsRemaining(String(prod.itemsRemaining));
    setEditDescription(prod.description);
    setEditSubCategory(prod.subCategory || '');
    setEditImageUrl(prod.imageUrl || '');
    setStoreMessage('');
    setStoreError('');
  };

  const handleSaveProductEdit = async (id: string) => {
    setStoreMessage('');
    setStoreError('');

    try {
      const res = await fetch('/api/cloudmore/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          price: Number(editPrice),
          itemsRemaining: Number(editItemsRemaining),
          description: editDescription,
          subCategory: editSubCategory.trim() || null,
          imageUrl: editImageUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStoreError(data?.error || `Could not update product (HTTP ${res.status}).`);
        return;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === id ? data.product : item))
      );
      setEditingId(null);
      setStoreMessage(`Updated "${data.product.title}".`);
    } catch (err) {
      setStoreError(
        err instanceof Error ? `Update error: ${err.message}` : 'Network error while updating product.'
      );
    }
  };

  const handleDeleteProduct = async (id: string, prodTitle: string) => {
    setStoreMessage('');
    setStoreError('');

    try {
      const res = await fetch(`/api/cloudmore/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStoreError(data?.error || `Could not delete product (HTTP ${res.status}).`);
        return;
      }

      setProducts((prev) => prev.filter((item) => item.id !== id));
      setStoreMessage(`Deleted "${prodTitle}".`);
    } catch (err) {
      setStoreError(
        err instanceof Error ? `Delete error: ${err.message}` : 'Network error while deleting product.'
      );
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black text-white">Admin Control Center</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your enterprise ventures, backend pipelines, and platform states.
          </p>
        </div>
        <Link
          href="/cloudmore-collections"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-xs font-semibold transition"
        >
          Open CloudMore Collections &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-900">Haya Structures</h3>
          <p className="text-xs text-slate-500 mt-1">Engineering tools &amp; API telemetry.</p>
          <Link href="/haya-structures" className="text-xs font-semibold text-blue-600 mt-4 block">
            View Live Suite &rarr;
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-900">Automation Workflows</h3>
          <p className="text-xs text-slate-500 mt-1">Manage Make.com / n8n cross-posting.</p>
          <span className="text-xs font-semibold text-purple-600 mt-4 block">Connected</span>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-900">System Security</h3>
          <p className="text-xs text-slate-500 mt-1">Admin Session Status: Active</p>
          <span className="text-xs font-semibold text-emerald-600 mt-4 block">Protected</span>
        </div>
      </div>

      {/* CloudMore 9:16 Slides Media Manager */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
              CloudMore Collections
            </span>
            <h2 className="text-xl font-extrabold text-white mt-0.5">
              TikTok &amp; Instagram 9:16 Slide Media
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Upload or link demo videos and images of any aspect ratio — frames scale automatically with object-cover.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {statusMessage && (
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
                {statusMessage}
              </span>
            )}
            {slideError && (
              <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-lg">
                {slideError}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(['tiktok', 'instagram'] as const).map((platform) => {
            const isTikTok = platform === 'tiktok';
            const label = isTikTok ? 'TikTok' : 'Instagram';
            const config = slides[platform];
            const isBusy = savingPlatform === platform;

            return (
              <div
                key={platform}
                className="rounded-xl bg-slate-950/80 border border-slate-800 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3
                    className={`text-base font-bold ${
                      isTikTok ? 'text-cyan-400' : 'text-pink-400'
                    }`}
                  >
                    {label} Slide (9:16) &bull;{' '}
                    <span className="text-xs uppercase text-slate-400">
                      {config.mediaType}
                    </span>
                  </h3>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResetAnimation(platform)}
                    className="text-xs text-slate-400 hover:text-white underline transition disabled:opacity-50"
                  >
                    Use Motion Demo
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Upload Demo Video or Image File
                  </label>
                  <input
                    type="file"
                    accept="video/*,image/*"
                    disabled={isBusy}
                    onChange={(e) => handleFileUpload(platform, e.target.files?.[0])}
                    className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-white hover:file:bg-slate-700 cursor-pointer disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Video URL (MP4 / WebM)
                  </label>
                  <input
                    type="text"
                    value={config.videoUrl}
                    disabled={isBusy}
                    onChange={(e) =>
                      updateSlideState(platform, { videoUrl: e.target.value })
                    }
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-purple-500/60 focus:outline-none px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Image URL (Photo Slide / Video Poster)
                  </label>
                  <input
                    type="text"
                    value={config.imageUrl}
                    disabled={isBusy}
                    onChange={(e) =>
                      updateSlideState(platform, { imageUrl: e.target.value })
                    }
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-purple-500/60 focus:outline-none px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSaveUrls(platform)}
                  className="w-full py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition"
                >
                  {isBusy ? 'Saving...' : `Save ${label} Slide`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* CloudMore Store Product & Order Manager (Admin Only) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
              CloudMore Marketplace Admin
            </span>
            <h2 className="text-xl font-extrabold text-white mt-0.5">
              Products, Pricing, Stock &amp; Orders
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Upload demo product pictures or URLs, set price, description, and items remaining, and review client orders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {storeMessage && (
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
                {storeMessage}
              </span>
            )}
            {storeError && (
              <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-lg">
                {storeError}
              </span>
            )}
          </div>
        </div>

        {/* Upload New Product Form */}
        <form
          onSubmit={handleCreateProduct}
          className="rounded-xl bg-slate-950/80 border border-slate-800 p-5 space-y-4"
        >
          <h3 className="text-sm font-bold uppercase tracking-wider text-purple-300">
            Add / Upload New Product
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Product Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Boxy Cotton T-Shirt"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Price (KES)
              </label>
              <input
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1800"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'Apparel' | 'Consignments' | 'Accessories')
                }
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="Apparel">Apparel</option>
                <option value="Consignments">Consignments</option>
                <option value="Accessories">Accessories</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Sub-Category / Type
              </label>
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="T-shirt, Trousers, Sweatshirts..."
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Items Remaining (Stock)
              </label>
              <input
                type="number"
                min="0"
                required
                value={itemsRemaining}
                onChange={(e) => setItemsRemaining(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Min Order Label
              </label>
              <input
                type="text"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                placeholder="1 pc"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Demo Picture File (max 2 MB) or Image URL
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleProductImageFile(e.target.files?.[0], (url) => setImageUrl(url))
                }
                className="block w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white mb-1.5"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or /images/demo.jpg"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write product description, material, fit, or consignment condition..."
              className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submittingProduct}
            className="px-5 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition cursor-pointer"
          >
            {submittingProduct ? 'Publishing...' : 'Upload & Publish Product'}
          </button>
        </form>

        {/* Existing Products Table / Editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Published Products ({products.length})
            </h3>
            <button
              type="button"
              onClick={loadStoreData}
              className="text-xs text-purple-300 hover:text-purple-200 underline cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {products.length === 0 ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-xs text-slate-400">
              No database products yet. Add your first product above to display it on CloudMore Collections.
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((prod) => {
                const isEditing = editingId === prod.id;
                return (
                  <div
                    key={prod.id}
                    className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {prod.imageUrl && (
                          <img
                            src={prod.imageUrl}
                            alt={prod.title}
                            className="h-14 w-10 rounded-lg object-cover border border-slate-800 shrink-0"
                          />
                        )}
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                            {prod.category}
                            {prod.subCategory ? ` • ${prod.subCategory}` : ''}
                          </span>
                          <h4 className="text-sm font-bold text-white">{prod.title}</h4>
                          <p className="text-xs text-cyan-300 font-semibold mt-0.5">
                            KES {prod.price.toLocaleString()} &bull; {prod.itemsRemaining} items remaining
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveProductEdit(prod.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditingProduct(prod)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Edit Price / Stock / Info
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod.id, prod.title)}
                              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Price (KES)</label>
                          <input
                            type="number"
                            min="1"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Items Remaining</label>
                          <input
                            type="number"
                            min="0"
                            value={editItemsRemaining}
                            onChange={(e) => setEditItemsRemaining(e.target.value)}
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Sub-Category</label>
                          <input
                            type="text"
                            value={editSubCategory}
                            onChange={(e) => setEditSubCategory(e.target.value)}
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Demo Picture File (max 2 MB) or Image URL
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handleProductImageFile(e.target.files?.[0], (url) =>
                                setEditImageUrl(url)
                              )
                            }
                            className="block w-full text-xs text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white mb-1.5"
                          />
                          <input
                            type="text"
                            value={editImageUrl}
                            onChange={(e) => setEditImageUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] text-slate-400 mb-1">Description</label>
                          <textarea
                            rows={2}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-300">{prod.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Incoming Orders List */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Client Orders ({orders.length})
          </h3>
          {orders.length === 0 ? (
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 text-xs text-slate-400">
              No database orders received yet.
            </div>
          ) : (
            <div className="space-y-2">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{ord.productTitle}</span>{' '}
                    <span className="text-slate-400">
                      &times; {ord.quantity} &bull; Buyer: {ord.buyerName} ({ord.buyerContact})
                    </span>
                    {ord.notes && (
                      <p className="text-[11px] text-slate-400 mt-0.5">Note: {ord.notes}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-cyan-300">
                      KES {ord.totalPrice.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {ord.orderCode} &bull; {ord.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
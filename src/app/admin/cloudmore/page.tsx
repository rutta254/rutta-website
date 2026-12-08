'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCloudMoreAdmin } from '../components/cloudmore/useCloudMoreAdmin';
import {
  CloudMoreStoreItem,
  STORE_SUBCATEGORIES,
  StoreCategory,
} from '../../(client)/cloudmore-collections/cloudmoreData';

const STORE_CATEGORIES: StoreCategory[] = ['Apparel', 'Consignments', 'Accessories'];
const CONDITIONS: Array<'New' | 'Thrifted' | 'Verified Consignment'> = [
  'New',
  'Thrifted',
  'Verified Consignment',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid file data'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function moveItemToIndex<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy.map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
}

export default function CloudMoAdminPage() {
  const {
    slides,
    statusMessage,
    slideError,
    savingPlatform,
    handleFileUpload,
    handleResetAnimation,
  } = useCloudMoreAdmin();

  const [storeItems, setStoreItems] = useState<CloudMoreStoreItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<StoreCategory>('Apparel');
  const [subCategory, setSubCategory] = useState<string>(STORE_SUBCATEGORIES.Apparel[0]);
  const [condition, setCondition] = useState<'New' | 'Thrifted' | 'Verified Consignment'>('New');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [storeNotice, setStoreNotice] = useState('');
  const [storeError, setStoreError] = useState('');
  const [submittingItem, setSubmittingItem] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  // Editing state for an existing item
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<StoreCategory>('Apparel');
  const [editSubCategory, setEditSubCategory] = useState<string>(STORE_SUBCATEGORIES.Apparel[0]);
  const [editCondition, setEditCondition] = useState<
    'New' | 'Thrifted' | 'Verified Consignment'
  >('New');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('0');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/cloudmore/products', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const rawProducts = Array.isArray(data?.products) ? data.products : [];
      const mapped: CloudMoreStoreItem[] = rawProducts.map(
        (
          p: {
            id: string;
            title: string;
            category?: StoreCategory;
            subCategory?: string | null;
            condition?: 'New' | 'Thrifted' | 'Verified Consignment';
            price: number;
            itemsRemaining?: number;
            stock?: number;
            description: string;
            imageUrl?: string | null;
            imageUrls?: string[] | null;
            sortOrder?: number | null;
          },
          index: number
        ) => {
          const cat: StoreCategory =
            p.category === 'Consignments' || p.category === 'Accessories'
              ? p.category
              : 'Apparel';
          const subList = STORE_SUBCATEGORIES[cat];
          const sub =
            p.subCategory && subList.includes(p.subCategory) ? p.subCategory : subList[0];
          const gallery = Array.isArray(p.imageUrls)
            ? p.imageUrls.filter(Boolean)
            : p.imageUrl
            ? [p.imageUrl]
            : [];

          return {
            id: p.id,
            title: p.title,
            category: cat,
            subCategory: sub,
            condition:
              p.condition || (cat === 'Consignments' ? 'Verified Consignment' : 'New'),
            price: Number(p.price) || 0,
            stock: Number(p.itemsRemaining ?? p.stock ?? 0),
            description: p.description || '',
            imageUrl: gallery[0] || undefined,
            imageUrls: gallery,
            sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : index,
          };
        }
      );
      mapped.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      setStoreItems(mapped);
    } catch {
      // Keep current list on transient error
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const handleCategorySelect = (nextCat: StoreCategory) => {
    setCategory(nextCat);
    setSubCategory(STORE_SUBCATEGORIES[nextCat][0]);
    if (nextCat === 'Consignments') {
      setCondition('Verified Consignment');
    } else if (condition === 'Verified Consignment') {
      setCondition('New');
    }
  };

  const handleProductImagesChange = async (files?: FileList | null) => {
    setStoreError('');
    if (!files || files.length === 0) return;

    const validFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setStoreError('Please choose valid image file(s) for the store listing.');
      return;
    }

    try {
      const encoded = await Promise.all(validFiles.map((file) => readFileAsDataUrl(file)));
      setImageUrls((prev) => [...prev, ...encoded]);
    } catch {
      setStoreError('Could not read one or more selected images.');
    }
  };

  const handleRemoveAngle = (indexToRemove: number) => {
    setImageUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAddStoreItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoreError('');
    setStoreNotice('');

    const cleanTitle = title.trim();
    const numericPrice = Number(price);
    const numericStock = Math.max(0, Math.floor(Number(stock) || 0));

    if (!cleanTitle) {
      setStoreError('Please enter a listing title.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setStoreError('Please enter a valid price greater than 0.');
      return;
    }

    setSubmittingItem(true);
    try {
      const primaryImage = imageUrls[0] || undefined;
      const payload = {
        title: cleanTitle,
        category,
        subCategory,
        condition,
        price: numericPrice,
        stock: numericStock,
        itemsRemaining: numericStock,
        sortOrder: 0,
        description:
          description.trim() ||
          `${cleanTitle} (${subCategory}) in ${condition} condition.`,
        imageUrl: primaryImage,
        imageUrls,
      };

      const res = await fetch('/api/cloudmore/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreError(data?.error || 'Failed to publish store listing.');
        return;
      }

      await loadProducts();
      setTitle('');
      setPrice('');
      setStock('1');
      setDescription('');
      setImageUrls([]);
      setStoreNotice(
        `Added "${cleanTitle}" (${imageUrls.length} ${
          imageUrls.length === 1 ? 'angle' : 'angles'
        }) under ${category} > ${subCategory}.`
      );
    } catch {
      setStoreError('Network error while publishing store listing.');
    } finally {
      setSubmittingItem(false);
    }
  };

  const startEditingItem = (item: CloudMoreStoreItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditSubCategory(item.subCategory);
    setEditCondition(item.condition);
    setEditPrice(String(item.price));
    setEditStock(String(item.stock));
    setEditDescription(item.description);
    setStoreError('');
    setStoreNotice('');
  };

  const cancelEditingItem = () => {
    setEditingId(null);
  };

  const handleSaveEditedItem = async (id: string) => {
    setStoreError('');
    setStoreNotice('');

    const cleanTitle = editTitle.trim();
    const numericPrice = Number(editPrice);
    const numericStock = Math.max(0, Math.floor(Number(editStock) || 0));
    const cleanDescription = editDescription.trim();

    if (!cleanTitle) {
      setStoreError('Title cannot be empty.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setStoreError('Price must be greater than 0.');
      return;
    }

    setSavingEdit(true);
    try {
      const payload = {
        id,
        title: cleanTitle,
        category: editCategory,
        subCategory: editSubCategory,
        condition: editCondition,
        price: numericPrice,
        itemsRemaining: numericStock,
        description:
          cleanDescription ||
          `${cleanTitle} (${editSubCategory}) in ${editCondition} condition.`,
      };

      const res = await fetch('/api/cloudmore/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStoreError(data?.error || 'Failed to save listing changes.');
        return;
      }

      setStoreItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                title: cleanTitle,
                category: editCategory,
                subCategory: editSubCategory,
                condition: editCondition,
                price: numericPrice,
                stock: numericStock,
                description: payload.description,
              }
            : item
        )
      );
      setEditingId(null);
      setStoreNotice(`Updated "${cleanTitle}".`);
    } catch {
      setStoreError('Network error while saving listing changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleReorderIndex = (fromIndex: number, toIndex: number) => {
    setStoreItems((prev) => moveItemToIndex(prev, fromIndex, toIndex));
    setStoreNotice('Order updated locally. Click "Save Order" to store this sequence.');
  };

  const handleSaveOrder = async () => {
    setStoreError('');
    setStoreNotice('');
    setSavingOrder(true);
    try {
      const ordered = storeItems.map((item, idx) => ({ ...item, sortOrder: idx }));
      setStoreItems(ordered);

      const results = await Promise.all(
        ordered.map((item, idx) =>
          fetch('/api/cloudmore/products', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: item.id, sortOrder: idx }),
          })
        )
      );

      const anyFailed = results.some((r) => !r.ok);
      if (anyFailed) {
        setStoreError(
          'Some items could not be reordered on the server (check that sortOrder exists on CloudMoreProduct).'
        );
        return;
      }

      setStoreNotice('Saved new store listing order.');
    } catch {
      setStoreError('Network error while saving listing order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleRemoveStoreItem = async (id: string, itemTitle: string) => {
    setStoreError('');
    setStoreNotice('');
    try {
      const res = await fetch(`/api/cloudmore/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setStoreError(data?.error || `Failed to remove "${itemTitle}".`);
        return;
      }
      setStoreItems((prev) =>
        prev
          .filter((item) => item.id !== id)
          .map((item, idx) => ({ ...item, sortOrder: idx }))
      );
      if (editingId === id) setEditingId(null);
      setStoreNotice(`Removed "${itemTitle}" from store.`);
    } catch {
      setStoreError(`Network error while removing "${itemTitle}".`);
    }
  };

  const handleDeleteCurrentMedia = async (platform: 'tiktok' | 'instagram') => {
    await handleResetAnimation(platform);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-fuchsia-400">
              CM CloudMore
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              CloudMo Gallery &amp; Store Admin
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/cloudmore-collections"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition"
            >
              View Client Page &rarr;
            </Link>
            <Link
              href="/admin"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition"
            >
              &larr; Admin Landing
            </Link>
          </div>
        </header>

        {/* Gallery Status Banners */}
        {statusMessage && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-semibold text-emerald-300">
            {statusMessage}
          </div>
        )}
        {slideError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs font-semibold text-rose-300">
            {slideError}
          </div>
        )}

        {/* Section 1: 9:16 TikTok & Instagram Gallery Slides */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              1. 9:16 Social Slides (TikTok &amp; Instagram)
            </h2>
            <p className="text-xs text-slate-400">
              Upload, replace, or reset the 9:16 media shown in the CloudMore Gallery showcase.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(['tiktok', 'instagram'] as const).map((platform) => {
              const isTikTok = platform === 'tiktok';
              const label = isTikTok ? 'TikTok Slide' : 'Instagram Slide';
              const current = slides[platform];
              const isBusy = savingPlatform === platform;
              const hasCustomMedia =
                current.mediaType !== 'animation' ||
                Boolean(current.videoUrl) ||
                Boolean(current.imageUrl);

              return (
                <div
                  key={platform}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3
                      className={`text-base font-extrabold ${
                        isTikTok ? 'text-cyan-400' : 'text-pink-400'
                      }`}
                    >
                      {label} (9:16)
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-slate-950 border border-slate-800 text-slate-300">
                      {current.mediaType}
                    </span>
                  </div>

                  <div className="aspect-[9/16] max-h-72 mx-auto rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                    {current.mediaType === 'video' && current.videoUrl ? (
                      <video
                        src={current.videoUrl}
                        poster={current.imageUrl || undefined}
                        controls
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : current.mediaType === 'image' && current.imageUrl ? (
                      <img
                        src={current.imageUrl}
                        alt={`${label} preview`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-4 space-y-1">
                        <p className="text-xs font-bold text-slate-300">Motion Animation Active</p>
                        <p className="text-[11px] text-slate-500">
                          Upload a 9:16 video or image to replace this slide on the client page.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">
                      Upload / Replace {isTikTok ? 'TikTok' : 'Instagram'} Video or Image
                    </label>
                    <input
                      type="file"
                      accept="video/*,image/*"
                      disabled={isBusy}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.currentTarget.value = '';
                        if (file) {
                          handleFileUpload(platform, file);
                        }
                      }}
                      className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-fuchsia-500 file:text-slate-950 hover:file:bg-fuchsia-400 cursor-pointer disabled:opacity-50"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isBusy || !hasCustomMedia}
                    onClick={() => handleDeleteCurrentMedia(platform)}
                    className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 border border-rose-500/40 text-rose-300 text-xs font-bold transition cursor-pointer"
                  >
                    {isBusy
                      ? 'Updating...'
                      : `Delete ${isTikTok ? 'TikTok' : 'Instagram'} Media`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: eBay-Style Store Item Uploader & Inventory */}
        <section className="space-y-5 border-t border-slate-800 pt-8">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              2. Store Listings: Upload, Edit &amp; Rearrange
            </h2>
            <p className="text-xs text-slate-400">
              Publish items with single or multiple angles, edit existing titles/descriptions/stock/price, and rearrange listing order.
            </p>
          </div>

          {storeNotice && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-semibold text-emerald-300">
              {storeNotice}
            </div>
          )}
          {storeError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs font-semibold text-rose-300">
              {storeError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Upload Form */}
            <form
              onSubmit={handleAddStoreItem}
              className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
            >
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Item Name / Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Heavyweight Hoodie or Vintage Brass Piece"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategorySelect(e.target.value as StoreCategory)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                  >
                    {STORE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Sub-Category
                  </label>
                  <select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                  >
                    {STORE_SUBCATEGORIES[category].map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="29.99"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) =>
                      setCondition(
                        e.target.value as 'New' | 'Thrifted' | 'Verified Consignment'
                      )
                    }
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-2 py-2 text-xs text-white"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Description &amp; Details
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Size, fabric/material, fit notes, authenticity, or consignment details..."
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-fuchsia-500 focus:outline-none px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Listing Pictures (Select 1 or Multiple Angles)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = e.target.files;
                    void handleProductImagesChange(files);
                    e.currentTarget.value = '';
                  }}
                  className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-500 file:text-slate-950 hover:file:bg-purple-400 cursor-pointer"
                />

                {imageUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {imageUrls.map((src, idx) => (
                      <div
                        key={`${src.slice(0, 24)}-${idx}`}
                        className="relative group w-20 h-24 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden p-1 flex items-center justify-center"
                      >
                        <img
                          src={src}
                          alt={`Angle ${idx + 1}`}
                          className="h-full w-full object-contain rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveAngle(idx)}
                          aria-label={`Remove angle ${idx + 1}`}
                          className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700 text-[10px] font-bold text-rose-300 hover:text-white cursor-pointer"
                        >
                          &times;
                        </button>
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.2 rounded bg-slate-950/85 text-[9px] font-semibold text-slate-300">
                          #{idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingItem}
                className="w-full py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition cursor-pointer"
              >
                {submittingItem ? 'Publishing Listing...' : 'Publish Store Listing'}
              </button>
            </form>

            {/* Current Listings List with Edit & Rearrange Controls */}
            <div className="lg:col-span-7 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <h3 className="text-sm font-extrabold text-white">
                  Current Store Listings ({storeItems.length})
                </h3>
                <button
                  type="button"
                  disabled={savingOrder || storeItems.length < 2}
                  onClick={handleSaveOrder}
                  className="px-3 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                >
                  {savingOrder ? 'Saving Order...' : 'Save Order'}
                </button>
              </div>

              <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
                {loadingProducts ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Loading store listings...
                  </p>
                ) : storeItems.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No store items yet. Publish your first item using the form.
                  </p>
                ) : (
                  storeItems.map((item, idx) => {
                    const angleCount =
                      Array.isArray(item.imageUrls) && item.imageUrls.length > 0
                        ? item.imageUrls.length
                        : item.imageUrl
                        ? 1
                        : 0;
                    const thumbSrc =
                      (Array.isArray(item.imageUrls) && item.imageUrls[0]) ||
                      item.imageUrl;
                    const isEditing = editingId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300 shrink-0 mt-0.5">
                              #{idx + 1}
                            </span>

                            <div className="w-12 h-16 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                              {thumbSrc ? (
                                <img
                                  src={thumbSrc}
                                  alt={item.title}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <span className="text-[10px] font-bold text-purple-400">
                                  {item.subCategory.slice(0, 3)}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 font-bold">
                                  {item.category} &bull; {item.subCategory}
                                </span>
                                <span className="text-slate-400">{item.condition}</span>
                                {angleCount > 0 && (
                                  <span className="text-cyan-300 font-semibold">
                                    &bull; {angleCount} {angleCount === 1 ? 'photo' : 'photos'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-white truncate mt-0.5">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                ${item.price.toFixed(2)} &bull; {item.stock} in stock
                              </p>
                              <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                isEditing ? cancelEditingItem() : startEditingItem(item)
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold transition cursor-pointer"
                            >
                              {isEditing ? 'Cancel' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStoreItem(item.id, item.title)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold transition cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Rearrange Controls */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-900 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleReorderIndex(idx, 0)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-800 text-slate-300 font-semibold transition cursor-pointer"
                            >
                              Top
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleReorderIndex(idx, idx - 1)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-800 text-slate-300 font-semibold transition cursor-pointer"
                            >
                              Up
                            </button>
                            <button
                              type="button"
                              disabled={idx === storeItems.length - 1}
                              onClick={() => handleReorderIndex(idx, idx + 1)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-800 text-slate-300 font-semibold transition cursor-pointer"
                            >
                              Down
                            </button>
                            <button
                              type="button"
                              disabled={idx === storeItems.length - 1}
                              onClick={() =>
                                handleReorderIndex(idx, storeItems.length - 1)
                              }
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-800 text-slate-300 font-semibold transition cursor-pointer"
                            >
                              Bottom
                            </button>
                          </div>

                          <label className="flex items-center gap-1.5 text-slate-400">
                            <span>Move to #</span>
                            <select
                              value={idx}
                              onChange={(e) =>
                                handleReorderIndex(idx, Number(e.target.value))
                              }
                              className="rounded bg-slate-900 border border-slate-800 px-2 py-1 text-slate-200 text-[11px]"
                            >
                              {storeItems.map((_, pos) => (
                                <option key={pos} value={pos}>
                                  {pos + 1}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        {/* Inline Edit Panel */}
                        {isEditing && (
                          <div className="rounded-xl bg-slate-900 border border-purple-500/40 p-3.5 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-300">
                                  Name / Title
                                </label>
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-slate-300">
                                    Price ($)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={editPrice}
                                    onChange={(e) => setEditPrice(e.target.value)}
                                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-slate-300">
                                    Stock Left
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editStock}
                                    onChange={(e) => setEditStock(e.target.value)}
                                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-300">
                                  Category
                                </label>
                                <select
                                  value={editCategory}
                                  onChange={(e) => {
                                    const nextCat = e.target.value as StoreCategory;
                                    setEditCategory(nextCat);
                                    setEditSubCategory(STORE_SUBCATEGORIES[nextCat][0]);
                                  }}
                                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                >
                                  {STORE_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                      {cat}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-300">
                                  Sub-Category
                                </label>
                                <select
                                  value={editSubCategory}
                                  onChange={(e) => setEditSubCategory(e.target.value)}
                                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                >
                                  {STORE_SUBCATEGORIES[editCategory].map((sub) => (
                                    <option key={sub} value={sub}>
                                      {sub}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-300">
                                  Condition
                                </label>
                                <select
                                  value={editCondition}
                                  onChange={(e) =>
                                    setEditCondition(
                                      e.target.value as
                                        | 'New'
                                        | 'Thrifted'
                                        | 'Verified Consignment'
                                    )
                                  }
                                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                                >
                                  {CONDITIONS.map((cond) => (
                                    <option key={cond} value={cond}>
                                      {cond}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[11px] font-semibold text-slate-300">
                                Description
                              </label>
                              <textarea
                                rows={2}
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>

                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={cancelEditingItem}
                                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveEditedItem(item.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer"
                              >
                                {savingEdit ? 'Saving...' : 'Save Changes'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
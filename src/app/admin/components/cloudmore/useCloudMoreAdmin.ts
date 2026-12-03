'use client';

import { useEffect, useState } from 'react';
import {
  AdminCloudMoreOrder,
  AdminCloudMoreProduct,
  AdminSlideConfig,
  CloudMoreSlidesState,
  DEFAULT_SLIDES_STATE,
  MAX_INLINE_IMAGE_BYTES,
} from '../../types';

export function useCloudMoreAdmin() {
  const [slides, setSlides] = useState<CloudMoreSlidesState>(DEFAULT_SLIDES_STATE);
  const [statusMessage, setStatusMessage] = useState('');
  const [slideError, setSlideError] = useState('');
  const [savingPlatform, setSavingPlatform] = useState<'tiktok' | 'instagram' | null>(null);

  const [products, setProducts] = useState<AdminCloudMoreProduct[]>([]);
  const [orders, setOrders] = useState<AdminCloudMoreOrder[]>([]);
  const [storeMessage, setStoreMessage] = useState('');
  const [storeError, setStoreError] = useState('');
  const [submittingProduct, setSubmittingProduct] = useState(false);

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<'Apparel' | 'Consignments' | 'Accessories'>('Apparel');
  const [subCategory, setSubCategory] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [itemsRemaining, setItemsRemaining] = useState('10');
  const [minOrder, setMinOrder] = useState('1 pc');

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
        setStoreError(errData?.error || `Products fetch returned HTTP ${prodRes.status}.`);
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
      setStatusMessage(`Saved ${platform === 'tiktok' ? 'TikTok' : 'Instagram'} slide settings.`);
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
      setStatusMessage(`Reset ${platform === 'tiktok' ? 'TikTok' : 'Instagram'} to motion animation.`);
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

      setProducts((prev) => prev.map((item) => (item.id === id ? data.product : item)));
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

  return {
    slides,
    statusMessage,
    slideError,
    savingPlatform,
    products,
    orders,
    storeMessage,
    storeError,
    submittingProduct,
    title,
    setTitle,
    price,
    setPrice,
    category,
    setCategory,
    subCategory,
    setSubCategory,
    description,
    setDescription,
    imageUrl,
    setImageUrl,
    itemsRemaining,
    setItemsRemaining,
    minOrder,
    setMinOrder,
    editingId,
    setEditingId,
    editPrice,
    setEditPrice,
    editItemsRemaining,
    setEditItemsRemaining,
    editDescription,
    setEditDescription,
    editSubCategory,
    setEditSubCategory,
    editImageUrl,
    setEditImageUrl,
    loadStoreData,
    updateSlideState,
    handleFileUpload,
    handleSaveUrls,
    handleResetAnimation,
    handleProductImageFile,
    handleCreateProduct,
    startEditingProduct,
    handleSaveProductEdit,
    handleDeleteProduct,
  };
}
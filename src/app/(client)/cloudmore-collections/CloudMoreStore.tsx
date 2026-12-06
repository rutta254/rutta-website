'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FaChevronLeft,
  FaChevronRight,
  FaMagnifyingGlass,
  FaStore,
  FaXmark,
} from 'react-icons/fa6';
import {
  AspectRatioOption,
  CloudMoreStoreItem,
  STORE_SUBCATEGORIES,
  StoreCategory,
} from './cloudmoreData';

type CategoryFilter = 'All' | StoreCategory;

const CATEGORIES: CategoryFilter[] = ['All', 'Apparel', 'Consignments', 'Accessories'];

function getAspectClass(ratio?: AspectRatioOption): string {
  return ratio === '9:16' ? 'aspect-[9/16]' : 'aspect-[3/4]';
}

function getItemImages(item: CloudMoreStoreItem): string[] {
  const combined = [
    ...(Array.isArray(item.imageUrls) ? item.imageUrls : []),
    ...(item.imageUrl ? [item.imageUrl] : []),
  ].filter(Boolean);
  return Array.from(new Set(combined));
}

export default function CloudMoreStore() {
  const [items, setItems] = useState<CloudMoreStoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItem, setActiveItem] = useState<CloudMoreStoreItem | null>(null);
  const [activeAngleIndex, setActiveAngleIndex] = useState(0);

  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/cloudmore/products', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const rawProducts = Array.isArray(data?.products) ? data.products : [];
        const mapped: CloudMoreStoreItem[] = rawProducts.map(
          (p: {
            id: string;
            title: string;
            category: StoreCategory;
            subCategory?: string | null;
            price: number;
            itemsRemaining?: number;
            stock?: number;
            description: string;
            imageUrl?: string | null;
            imageUrls?: string[] | null;
            aspectRatio?: AspectRatioOption | null;
          }) => {
            const cat: StoreCategory =
              p.category === 'Consignments' || p.category === 'Accessories'
                ? p.category
                : 'Apparel';
            const subList = STORE_SUBCATEGORIES[cat];
            const sub =
              p.subCategory && subList.includes(p.subCategory)
                ? p.subCategory
                : subList[0];
            const ratio: AspectRatioOption = p.aspectRatio === '9:16' ? '9:16' : '3:4';
            const rawGallery = Array.isArray(p.imageUrls)
              ? p.imageUrls.filter(Boolean)
              : [];
            const primaryImg = p.imageUrl || rawGallery[0] || undefined;
            const gallery = primaryImg
              ? Array.from(new Set([primaryImg, ...rawGallery]))
              : rawGallery;

            return {
              id: p.id,
              title: p.title,
              category: cat,
              subCategory: sub,
              condition: cat === 'Consignments' ? 'Verified Consignment' : 'New',
              price: Number(p.price) || 0,
              stock: Number(p.itemsRemaining ?? p.stock ?? 0),
              description: p.description || '',
              imageUrl: primaryImg,
              imageUrls: gallery,
              aspectRatio: ratio,
            };
          }
        );
        setItems(mapped);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const availableSubCategories = useMemo(() => {
    if (selectedCategory === 'All') {
      return [
        ...STORE_SUBCATEGORIES.Apparel,
        ...STORE_SUBCATEGORIES.Consignments,
        ...STORE_SUBCATEGORIES.Accessories,
      ];
    }
    return STORE_SUBCATEGORIES[selectedCategory];
  }, [selectedCategory]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedSubCategory !== 'All' && item.subCategory !== selectedSubCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.subCategory.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, selectedSubCategory, searchQuery]);

  const handleCategoryChange = (cat: CategoryFilter) => {
    setSelectedCategory(cat);
    setSelectedSubCategory('All');
  };

  const openItemDetails = (item: CloudMoreStoreItem) => {
    setActiveItem(item);
    setActiveAngleIndex(0);
  };

  const modalImages = activeItem ? getItemImages(activeItem) : [];
  const safeAngleIndex =
    modalImages.length > 0 ? activeAngleIndex % modalImages.length : 0;

  const stepAngle = (delta: number) => {
    if (modalImages.length <= 1) return;
    setActiveAngleIndex(
      (prev) => (prev + delta + modalImages.length) % modalImages.length
    );
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) > 40) {
      if (diff < 0) {
        stepAngle(1);
      } else {
        stepAngle(-1);
      }
    }
  };

  return (
    <section id="store" className="scroll-mt-20 space-y-5 pt-2">
      <div className="border-b border-slate-900 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-purple-400 flex items-center gap-2">
            <FaStore /> Online Store
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            CloudMore Marketplace
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse Apparel, Consignments, and Accessories with detailed listing specs and pricing.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <FaMagnifyingGlass className="text-xs text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search T-shirts, caps, antiques..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-purple-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Main Category Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                active
                  ? 'bg-purple-500 text-slate-950 border-purple-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Sub-Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <button
          type="button"
          onClick={() => setSelectedSubCategory('All')}
          className={`px-3 py-1 rounded-lg border whitespace-nowrap transition cursor-pointer ${
            selectedSubCategory === 'All'
              ? 'bg-slate-800 text-white border-purple-500/60 font-semibold'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
        >
          All Items
        </button>
        {availableSubCategories.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSelectedSubCategory(sub)}
            className={`px-3 py-1 rounded-lg border whitespace-nowrap transition cursor-pointer ${
              selectedSubCategory === sub
                ? 'bg-slate-800 text-purple-300 border-purple-500/60 font-semibold'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {/* eBay-Style Listing Grid */}
      {loading ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-8 text-center text-xs text-slate-400">
          Loading store listings...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-8 text-center text-xs text-slate-400">
          {items.length === 0
            ? 'No store items published yet. Add items from the CloudMore Admin page.'
            : 'No listings matched your filter. Try another category or clear your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {filteredItems.map((item) => {
            const ratio: AspectRatioOption = item.aspectRatio === '9:16' ? '9:16' : '3:4';
            const itemImages = getItemImages(item);
            const coverSrc = itemImages[0];

            return (
              <article
                key={item.id}
                className="rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-purple-500/40 overflow-hidden flex flex-col justify-between transition shadow-lg"
              >
                <div>
                  <div
                    onClick={() => openItemDetails(item)}
                    className={`relative w-full ${getAspectClass(
                      ratio
                    )} bg-slate-950 border-b border-slate-800/80 overflow-hidden flex items-center justify-center p-2 cursor-pointer`}
                  >
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={item.title}
                        className="h-full w-full object-contain rounded-lg"
                      />
                    ) : (
                      <div className="text-center px-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                          {item.subCategory}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {ratio} frame
                        </p>
                      </div>
                    )}

                    {itemImages.length > 1 && (
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/85 border border-slate-700 text-[10px] font-bold text-purple-300">
                        {itemImages.length} angles
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-bold">
                        {item.category} &bull; {item.subCategory}
                      </span>
                      <span className="text-slate-400 font-medium">
                        {item.condition} &bull; {ratio}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-slate-800/70 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-lg font-black text-white">
                      ${item.price.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.stock > 0 ? `${item.stock} available` : 'Out of stock'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openItemDetails(item)}
                    className="px-3.5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* eBay-Style Item Detail Modal with Multi-Angle Swipe & Thumbnails */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="max-w-md w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className={`relative w-full max-h-[55vh] ${getAspectClass(
                activeItem.aspectRatio
              )} mx-auto bg-slate-950 border-b border-slate-800 flex items-center justify-center overflow-hidden p-2 select-none`}
            >
              {modalImages.length > 0 ? (
                <img
                  src={modalImages[safeAngleIndex]}
                  alt={`${activeItem.title} angle ${safeAngleIndex + 1}`}
                  className="h-full w-full object-contain rounded-lg"
                />
              ) : (
                <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                  {activeItem.category} &bull; {activeItem.subCategory}
                </span>
              )}

              {modalImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepAngle(-1)}
                    aria-label="Previous angle"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-slate-700 text-white text-xs transition cursor-pointer"
                  >
                    <FaChevronLeft />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepAngle(1)}
                    aria-label="Next angle"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-slate-700 text-white text-xs transition cursor-pointer"
                  >
                    <FaChevronRight />
                  </button>
                  <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-slate-700 text-[10px] font-bold text-slate-200">
                    Angle {safeAngleIndex + 1} / {modalImages.length} &bull; Swipe
                  </span>
                </>
              )}
            </div>

            {modalImages.length > 1 && (
              <div className="px-5 pt-3 flex items-center gap-2 overflow-x-auto">
                {modalImages.map((src, idx) => {
                  const isCurrent = idx === safeAngleIndex;
                  return (
                    <button
                      key={`${src.slice(0, 24)}-${idx}`}
                      type="button"
                      onClick={() => setActiveAngleIndex(idx)}
                      className={`w-12 h-14 rounded-lg bg-slate-950 border p-0.5 shrink-0 overflow-hidden transition cursor-pointer ${
                        isCurrent
                          ? 'border-purple-400 ring-1 ring-purple-400'
                          : 'border-slate-800 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Angle ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-purple-400">
                    {activeItem.category} &bull; {activeItem.subCategory}
                  </div>
                  <h3 className="text-xl font-extrabold text-white mt-0.5">
                    {activeItem.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  aria-label="Close item details"
                  className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <FaXmark />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {activeItem.description}
              </p>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px]">Condition</span>
                  <span className="font-bold text-white">{activeItem.condition}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Availability</span>
                  <span className="font-bold text-emerald-400">{activeItem.stock} in stock</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Price</span>
                  <span className="font-black text-white">${activeItem.price.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
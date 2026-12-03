'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  FaBagShopping,
  FaChevronDown,
  FaCircleCheck,
  FaFilter,
  FaStore,
  FaXmark,
} from 'react-icons/fa6';

export type MainCategory = 'Apparel' | 'Consignments' | 'Accessories';

export type StoreProduct = {
  id: string;
  title: string;
  price: number;
  category: MainCategory;
  subCategory?: string | null;
  description: string;
  imageUrl?: string | null;
  itemsRemaining: number;
  minOrder?: string | null;
};

type SubmittedOrder = {
  orderId: string;
  productTitle: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  buyerName: string;
  buyerContact: string;
  notes: string;
  createdAt: string;
};

const ORDERS_STORAGE_KEY = 'cloudmore_store_orders_v1';

const SUBCATEGORY_OPTIONS: Record<MainCategory, string[]> = {
  Apparel: ['All Apparel', 'T-shirt', 'Trousers', 'Sweatshirts', 'Hoodies', 'Jackets'],
  Consignments: ['All Consignments', 'Collectibles', 'Designer', 'Outerwear', 'Antiques'],
  Accessories: ['All Accessories', 'Caps', 'Spectacles', 'Skimasks', 'Bags', 'Jewelry'],
};

const SEED_PRODUCTS: StoreProduct[] = [
  {
    id: 'app-1',
    title: 'Studio Heavyweight T-Shirt',
    price: 1600,
    category: 'Apparel',
    subCategory: 'T-shirt',
    description: 'Boxy breathable cotton tee built for clean everyday styling.',
    imageUrl: '',
    itemsRemaining: 14,
    minOrder: '1 pc',
  },
  {
    id: 'app-2',
    title: 'Relaxed Utility Trousers',
    price: 3200,
    category: 'Apparel',
    subCategory: 'Trousers',
    description: 'Structured tapered trousers with deep pockets and versatile drape.',
    imageUrl: '',
    itemsRemaining: 9,
    minOrder: '1 pc',
  },
  {
    id: 'app-3',
    title: 'Fleece Crew Sweatshirt',
    price: 2500,
    category: 'Apparel',
    subCategory: 'Sweatshirts',
    description: 'Soft-brushed crewneck sweatshirt with ribbed collar and cuffs.',
    imageUrl: '',
    itemsRemaining: 11,
    minOrder: '1 pc',
  },
  {
    id: 'app-4',
    title: 'Graphic Drop T-Shirt',
    price: 1850,
    category: 'Apparel',
    subCategory: 'T-shirt',
    description: 'Crisp statement tee from our seasonal CloudMore apparel line.',
    imageUrl: '',
    itemsRemaining: 7,
    minOrder: '1 pc',
  },
  {
    id: 'app-5',
    title: 'Pleated Wide Trousers',
    price: 3400,
    category: 'Apparel',
    subCategory: 'Trousers',
    description: 'Tailored flow trousers suited for smart-casual or streetwear fits.',
    imageUrl: '',
    itemsRemaining: 6,
    minOrder: '1 pc',
  },
  {
    id: 'app-6',
    title: 'Washed Boxy Sweatshirt',
    price: 2700,
    category: 'Apparel',
    subCategory: 'Sweatshirts',
    description: 'Vintage-wash sweatshirt with heavyweight warmth and clean hem.',
    imageUrl: '',
    itemsRemaining: 8,
    minOrder: '1 pc',
  },
  {
    id: 'app-7',
    title: 'Essential Ribbed T-Shirt',
    price: 1500,
    category: 'Apparel',
    subCategory: 'T-shirt',
    description: 'Daily rotation tee with reinforced neckband and tailored fit.',
    imageUrl: '',
    itemsRemaining: 16,
    minOrder: '1 pc',
  },
  {
    id: 'app-8',
    title: 'Cargo Stitch Trousers',
    price: 3600,
    category: 'Apparel',
    subCategory: 'Trousers',
    description: 'Contrast-stitched cargo trousers with adjustable ankle cuffs.',
    imageUrl: '',
    itemsRemaining: 5,
    minOrder: '1 pc',
  },
  {
    id: 'app-9',
    title: 'Zip-Neck Pullover Sweatshirt',
    price: 2950,
    category: 'Apparel',
    subCategory: 'Sweatshirts',
    description: 'Quarter-zip sweatshirt for easy layering across cool evenings.',
    imageUrl: '',
    itemsRemaining: 10,
    minOrder: '1 pc',
  },
  {
    id: 'app-10',
    title: 'Archive Edition Hoodie',
    price: 3800,
    category: 'Apparel',
    subCategory: 'Hoodies',
    description: 'Extended drop heavyweight hoodie with double-lined hood.',
    imageUrl: '',
    itemsRemaining: 4,
    minOrder: '1 pc',
  },
  {
    id: 'con-1',
    title: 'Collector Archive Piece #01',
    price: 5200,
    category: 'Consignments',
    subCategory: 'Collectibles',
    description: 'Authenticated consignment collectible kept in display-grade condition.',
    imageUrl: '',
    itemsRemaining: 3,
    minOrder: '1 pc',
  },
  {
    id: 'con-2',
    title: 'Designer Runway Knit',
    price: 6400,
    category: 'Consignments',
    subCategory: 'Designer',
    description: 'Curated consignment designer piece with standout texture and cut.',
    imageUrl: '',
    itemsRemaining: 2,
    minOrder: '1 pc',
  },
  {
    id: 'con-3',
    title: 'Vintage Field Jacket',
    price: 4900,
    category: 'Consignments',
    subCategory: 'Outerwear',
    description: 'Thrifted & verified consignment jacket with timeless field details.',
    imageUrl: '',
    itemsRemaining: 4,
    minOrder: '1 pc',
  },
  {
    id: 'con-4',
    title: 'Limited Edition Memorabilia',
    price: 7500,
    category: 'Consignments',
    subCategory: 'Collectibles',
    description: 'Rare consignment item sourced for collectors and enthusiasts.',
    imageUrl: '',
    itemsRemaining: 2,
    minOrder: '1 pc',
  },
  {
    id: 'acc-1',
    title: 'Structured 6-Panel Cap',
    price: 1400,
    category: 'Accessories',
    subCategory: 'Caps',
    description: 'Curved-brim cap with embroidered finish and adjustable strap.',
    imageUrl: '',
    itemsRemaining: 15,
    minOrder: '1 pc',
  },
  {
    id: 'acc-2',
    title: 'Acetate Frame Spectacles',
    price: 2200,
    category: 'Accessories',
    subCategory: 'Spectacles',
    description: 'Sharp optical/fashion frames with lightweight hinge comfort.',
    imageUrl: '',
    itemsRemaining: 9,
    minOrder: '1 pc',
  },
  {
    id: 'acc-3',
    title: 'Knit Skimask & Crossbody Bag',
    price: 2600,
    category: 'Accessories',
    subCategory: 'Skimasks',
    description: 'Street-ready accessory pairing with breathable knit and compact carry.',
    imageUrl: '',
    itemsRemaining: 8,
    minOrder: '1 set',
  },
  {
    id: 'acc-4',
    title: 'Everyday Sling & Tote Bag',
    price: 2400,
    category: 'Accessories',
    subCategory: 'Bags',
    description: 'Durable daily carry bag designed for essentials and quick trips.',
    imageUrl: '',
    itemsRemaining: 12,
    minOrder: '1 pc',
  },
];

function normalizeCategory(cat: string): MainCategory {
  const lower = cat.trim().toLowerCase();
  if (lower.startsWith('consign')) return 'Consignments';
  if (lower.startsWith('access')) return 'Accessories';
  return 'Apparel';
}

export default function CloudMoreStore() {
  const [products, setProducts] = useState<StoreProduct[]>(SEED_PRODUCTS);
  const [isDbBacked, setIsDbBacked] = useState(false);

  const [activeMainCategory, setActiveMainCategory] = useState<'All' | MainCategory>('All');
  const [apparelSubFilter, setApparelSubFilter] = useState<string>('All Apparel');
  const [consignmentsSubFilter, setConsignmentsSubFilter] = useState<string>('All Consignments');
  const [accessoriesSubFilter, setAccessoriesSubFilter] = useState<string>('All Accessories');
  const [searchQuery, setSearchQuery] = useState('');

  const [expandedCategories, setExpandedCategories] = useState<Record<MainCategory, boolean>>({
    Apparel: false,
    Consignments: false,
    Accessories: false,
  });

  // Order modal state
  const [orderingProduct, setOrderingProduct] = useState<StoreProduct | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [orderSuccess, setOrderSuccess] = useState<SubmittedOrder | null>(null);
  const [orderError, setOrderError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/cloudmore/products', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data?.products)) return;
      setIsDbBacked(true);
      if (data.products.length > 0) {
        const mapped: StoreProduct[] = data.products.map((p: StoreProduct) => ({
          ...p,
          category: normalizeCategory(String(p.category || 'Apparel')),
        }));
        setProducts(mapped);
      } else {
        setProducts([]);
      }
    } catch {
      // Keep seeded fallback items if API is unavailable
    }
  };

  useEffect(() => {
    fetchProducts();

    try {
      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        if (Array.isArray(parsed)) setOrders(parsed);
      }
    } catch {
      // Ignore localStorage read errors
    }
  }, []);

  const getSubFilterValue = (cat: MainCategory) => {
    if (cat === 'Apparel') return apparelSubFilter;
    if (cat === 'Consignments') return consignmentsSubFilter;
    return accessoriesSubFilter;
  };

  const setSubFilterValue = (cat: MainCategory, val: string) => {
    if (cat === 'Apparel') setApparelSubFilter(val);
    else if (cat === 'Consignments') setConsignmentsSubFilter(val);
    else setAccessoriesSubFilter(val);
  };

  const filterCategoryItems = useMemo(() => {
    return (cat: MainCategory) => {
      const subFilter = getSubFilterValue(cat);
      const allLabel = `All ${cat}`;
      const q = searchQuery.trim().toLowerCase();

      return products.filter((item) => {
        if (item.category !== cat) return false;
        if (
          subFilter &&
          subFilter !== allLabel &&
          (item.subCategory || '').toLowerCase() !== subFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          (item.subCategory || '').toLowerCase().includes(q)
        );
      });
    };
  }, [
    products,
    apparelSubFilter,
    consignmentsSubFilter,
    accessoriesSubFilter,
    searchQuery,
  ]);

  const toggleCategoryMore = (cat: MainCategory) => {
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const openOrderModal = (product: StoreProduct) => {
    if (product.itemsRemaining <= 0) return;
    setOrderingProduct(product);
    setQuantity(1);
    setOrderSuccess(null);
    setOrderError('');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingProduct || submittingOrder) return;

    setOrderError('');
    setSubmittingOrder(true);

    const maxQty = Math.max(1, orderingProduct.itemsRemaining);
    const qty = Math.min(maxQty, Math.max(1, Number(quantity) || 1));

    try {
      if (isDbBacked) {
        const res = await fetch('/api/cloudmore/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: orderingProduct.id,
            quantity: qty,
            buyerName: buyerName.trim(),
            buyerContact: buyerContact.trim(),
            notes: orderNotes.trim() || null,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setOrderError(data?.error || 'Could not place order.');
          setSubmittingOrder(false);
          return;
        }

        const dbOrder = data.order;
        const dbProduct = data.product as StoreProduct | undefined;

        const createdOrder: SubmittedOrder = {
          orderId: dbOrder?.orderCode || `CM-${Math.floor(100000 + Math.random() * 900000)}`,
          productTitle: dbOrder?.productTitle || orderingProduct.title,
          unitPrice: dbOrder?.unitPrice ?? orderingProduct.price,
          quantity: dbOrder?.quantity ?? qty,
          totalPrice: dbOrder?.totalPrice ?? orderingProduct.price * qty,
          buyerName: dbOrder?.buyerName || buyerName.trim(),
          buyerContact: dbOrder?.buyerContact || buyerContact.trim(),
          notes: dbOrder?.notes || orderNotes.trim(),
          createdAt: dbOrder?.createdAt
            ? new Date(dbOrder.createdAt).toLocaleString()
            : new Date().toLocaleString(),
        };

        if (dbProduct) {
          setProducts((prev) =>
            prev.map((item) =>
              item.id === dbProduct.id
                ? { ...item, itemsRemaining: dbProduct.itemsRemaining }
                : item
            )
          );
        } else {
          setProducts((prev) =>
            prev.map((item) =>
              item.id === orderingProduct.id
                ? { ...item, itemsRemaining: Math.max(0, item.itemsRemaining - qty) }
                : item
            )
          );
        }

        const nextOrders = [createdOrder, ...orders];
        setOrders(nextOrders);
        setOrderSuccess(createdOrder);
        setBuyerName('');
        setBuyerContact('');
        setOrderNotes('');

        try {
          localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
        } catch {
          // Ignore localStorage write errors
        }
      } else {
        const createdOrder: SubmittedOrder = {
          orderId: `CM-${Math.floor(100000 + Math.random() * 900000)}`,
          productTitle: orderingProduct.title,
          unitPrice: orderingProduct.price,
          quantity: qty,
          totalPrice: orderingProduct.price * qty,
          buyerName: buyerName.trim(),
          buyerContact: buyerContact.trim(),
          notes: orderNotes.trim(),
          createdAt: new Date().toLocaleString(),
        };

        setProducts((prev) =>
          prev.map((item) =>
            item.id === orderingProduct.id
              ? { ...item, itemsRemaining: Math.max(0, item.itemsRemaining - qty) }
              : item
          )
        );

        const nextOrders = [createdOrder, ...orders];
        setOrders(nextOrders);
        setOrderSuccess(createdOrder);
        setBuyerName('');
        setBuyerContact('');
        setOrderNotes('');

        try {
          localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
        } catch {
          // Ignore localStorage write errors
        }
      }
    } catch {
      setOrderError('Network error while submitting order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const renderBig9x16Card = (product: StoreProduct) => {
    const soldOut = product.itemsRemaining <= 0;

    return (
      <div
        key={product.id}
        onClick={() => openOrderModal(product)}
        className={`group relative w-full aspect-[9/16] rounded-[1.75rem] bg-slate-900/90 border border-slate-800 overflow-hidden flex flex-col justify-between shadow-2xl transition-all ${
          soldOut
            ? 'opacity-65 cursor-not-allowed'
            : 'hover:border-purple-500/60 hover:-translate-y-0.5 cursor-pointer'
        }`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-purple-950/35 via-slate-950 to-slate-950 flex flex-col items-center justify-center px-4 text-center">
            <span className="px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-[10px] font-bold uppercase tracking-widest text-purple-300">
              9:16 • {product.subCategory || product.category}
            </span>
            <p className="mt-3 text-xs font-semibold text-slate-300 line-clamp-2">
              {product.title}
            </p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/40" />

        <div className="relative z-10 p-3.5 flex items-center justify-between gap-2">
          <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-[10px] font-bold text-purple-300 backdrop-blur-sm truncate">
            {product.subCategory || product.category}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-[10px] font-semibold text-slate-200 backdrop-blur-sm whitespace-nowrap">
            {soldOut ? 'Sold out' : `${product.itemsRemaining} left`}
          </span>
        </div>

        <div className="relative z-10 p-3.5 space-y-2 bg-slate-950/75 backdrop-blur-sm border-t border-slate-800/70">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug line-clamp-2">
              {product.title}
            </h4>
            <span className="text-xs sm:text-sm font-black text-cyan-300 whitespace-nowrap">
              KES {product.price.toLocaleString()}
            </span>
          </div>

          <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
            {product.description}
          </p>

          <div className="pt-1 flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400">
              Min: {product.minOrder || '1 pc'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500 text-slate-950 text-[11px] font-bold">
              <FaBagShopping /> {soldOut ? 'Out' : 'Order'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderCategorySection = (cat: MainCategory, initialLimit: number) => {
    const matching = filterCategoryItems(cat);
    const isExpanded = expandedCategories[cat];
    const visibleItems = isExpanded ? matching : matching.slice(0, initialLimit);
    const hasMoreToReveal = matching.length > initialLimit;

    return (
      <div
        key={cat}
        className="space-y-4 rounded-2xl bg-slate-900/45 border border-slate-800/90 p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-white">{cat}</h3>
            <p className="text-xs text-slate-400">
              Showing {visibleItems.length} of {matching.length} {cat.toLowerCase()} items
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor={`subfilter-${cat}`}
              className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
            >
              Type:
            </label>
            <select
              id={`subfilter-${cat}`}
              value={getSubFilterValue(cat)}
              onChange={(e) => setSubFilterValue(cat, e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-purple-200 focus:outline-none focus:border-purple-500"
            >
              {SUBCATEGORY_OPTIONS[cat].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visibleItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleItems.map(renderBig9x16Card)}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-6 text-center text-xs text-slate-400">
            No {cat.toLowerCase()} items match your current filter or search.
          </div>
        )}

        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={() => toggleCategoryMore(cat)}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-purple-500/40 text-xs font-bold text-purple-300 transition cursor-pointer"
          >
            <span>
              {isExpanded
                ? `Show Less ${cat}`
                : hasMoreToReveal
                  ? `More ${cat} (${matching.length - initialLimit} more)`
                  : `More ${cat}`}
            </span>
            <FaChevronDown
              className={`text-[11px] transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>
    );
  };

  return (
    <section id="store" className="scroll-mt-28 space-y-6">
      <div className="border-b border-slate-900 pb-4">
        <span className="text-xs font-bold uppercase tracking-widest text-purple-400 flex items-center gap-2">
          <FaStore /> CloudMore Marketplace
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
          Online Storefront
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Browse big 9:16 product slides across Apparel, Consignments, and Accessories — filter by type or click a slide to order.
        </p>
      </div>

      <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Apparel', 'Consignments', 'Accessories'] as const).map((tab) => {
              const active = activeMainCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveMainCategory(tab);
                    if (tab !== 'All') {
                      setExpandedCategories((prev) => ({ ...prev, [tab]: true }));
                    }
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-purple-500 text-slate-950 border-purple-400 shadow-md shadow-purple-500/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {tab === 'All' ? 'All (3 Lines)' : tab}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search T-shirt, trousers, sweatshirts, consignments..."
            className="w-full lg:w-72 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
          {(['Apparel', 'Consignments', 'Accessories'] as MainCategory[]).map((cat) => (
            <div
              key={cat}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                <FaFilter className="text-purple-400 text-[10px]" /> {cat}
              </span>
              <select
                aria-label={`Filter ${cat} type`}
                value={getSubFilterValue(cat)}
                onChange={(e) => {
                  setSubFilterValue(cat, e.target.value);
                  if (activeMainCategory === 'All') {
                    setActiveMainCategory(cat);
                  }
                }}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-semibold text-white focus:outline-none focus:border-purple-500"
              >
                {SUBCATEGORY_OPTIONS[cat].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {activeMainCategory === 'All' ? (
        <div className="space-y-6">
          {(['Apparel', 'Consignments', 'Accessories'] as MainCategory[]).map((cat) =>
            renderCategorySection(cat, 3)
          )}
        </div>
      ) : (
        renderCategorySection(activeMainCategory, 9)
      )}

      {orders.length > 0 && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">
            Recent Orders ({orders.length})
          </h3>
          <div className="space-y-2">
            {orders.slice(0, 5).map((ord) => (
              <div
                key={ord.orderId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950 border border-slate-800/80 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{ord.productTitle}</span>{' '}
                  <span className="text-slate-400">
                    &times; {ord.quantity} ({ord.buyerName})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-cyan-300">
                    KES {ord.totalPrice.toLocaleString()}
                  </span>
                  <span className="text-[11px] text-slate-500">{ord.orderId}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {orderingProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOrderingProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                  {orderingProduct.category}
                  {orderingProduct.subCategory ? ` • ${orderingProduct.subCategory}` : ''}
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {orderingProduct.title}
                </h3>
                <p className="text-xs font-bold text-cyan-300 mt-1">
                  KES {orderingProduct.price.toLocaleString()} each &bull; {orderingProduct.itemsRemaining} left
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderingProduct(null)}
                className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              >
                <FaXmark />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {orderingProduct.description}
            </p>

            {orderSuccess ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <FaCircleCheck /> Order Placed ({orderSuccess.orderId})
                </div>
                <p className="text-slate-200">
                  {orderSuccess.quantity} &times; {orderSuccess.productTitle} — Total:{' '}
                  <span className="font-bold text-cyan-300">
                    KES {orderSuccess.totalPrice.toLocaleString()}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setOrderingProduct(null)}
                  className="mt-2 w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-3">
                {orderError && (
                  <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                    {orderError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Quantity (Max {orderingProduct.itemsRemaining})
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={orderingProduct.itemsRemaining}
                    required
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.min(
                          orderingProduct.itemsRemaining,
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Phone or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerContact}
                    onChange={(e) => setBuyerContact(e.target.value)}
                    placeholder="+254 7... or you@example.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Delivery / Size Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Preferred size, location, or notes..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-400">Order Total:</span>
                  <span className="text-base font-extrabold text-cyan-300">
                    KES {(orderingProduct.price * quantity).toLocaleString()}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="w-full py-3 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer"
                >
                  {submittingOrder ? 'Submitting Order...' : 'Confirm Order'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
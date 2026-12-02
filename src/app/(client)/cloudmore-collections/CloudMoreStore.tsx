'use client';

import { useEffect, useState } from 'react';
import {
  FaBagShopping,
  FaCircleCheck,
  FaPlus,
  FaStore,
  FaXmark,
} from 'react-icons/fa6';

export type StoreProduct = {
  id: string;
  title: string;
  price: number;
  category: 'Apparel' | 'Consignments' | 'Accessories';
  description: string;
  imageUrl: string;
  minOrder?: string;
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

const PRODUCTS_STORAGE_KEY = 'cloudmore_store_products_v1';
const ORDERS_STORAGE_KEY = 'cloudmore_store_orders_v1';

const DEFAULT_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-1',
    title: 'Heavyweight Street Hoodie',
    price: 2800,
    category: 'Apparel',
    description: 'Structured brushed-cotton hoodie with relaxed fit for everyday wear and layering.',
    imageUrl: '',
    minOrder: '1 pc',
  },
  {
    id: 'prod-2',
    title: 'Curated Consignment Jacket',
    price: 4500,
    category: 'Consignments',
    description: 'Hand-selected consignment outerwear piece in clean condition with statement finish.',
    imageUrl: '',
    minOrder: '1 pc',
  },
  {
    id: 'prod-3',
    title: 'Eyewear, Cap & Bag Bundle',
    price: 1950,
    category: 'Accessories',
    description: 'Versatile finishing accessories curated to pair effortlessly with apparel rotations.',
    imageUrl: '',
    minOrder: '1 set',
  },
];

export default function CloudMoreStore() {
  const [products, setProducts] = useState<StoreProduct[]>(DEFAULT_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Add / Upload product modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState<'Apparel' | 'Consignments' | 'Accessories'>('Apparel');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newMinOrder, setNewMinOrder] = useState('1 pc');

  // Click-to-order modal state
  const [orderingProduct, setOrderingProduct] = useState<StoreProduct | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orders, setOrders] = useState<SubmittedOrder[]>([]);
  const [orderSuccess, setOrderSuccess] = useState<SubmittedOrder | null>(null);

  useEffect(() => {
    try {
      const savedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (savedProducts) {
        const parsed = JSON.parse(savedProducts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProducts(parsed);
        }
      }
      const savedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders);
        if (Array.isArray(parsedOrders)) {
          setOrders(parsedOrders);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const persistProducts = (updated: StoreProduct[]) => {
    setProducts(updated);
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(newPrice);
    if (!newTitle.trim() || Number.isNaN(numericPrice) || numericPrice <= 0) return;

    const item: StoreProduct = {
      id: `prod-${Date.now()}`,
      title: newTitle.trim(),
      price: numericPrice,
      category: newCategory,
      description: newDescription.trim() || 'Fresh CloudMore Collections listing.',
      imageUrl: newImageUrl.trim(),
      minOrder: newMinOrder.trim() || '1 pc',
    };

    persistProducts([item, ...products]);
    setNewTitle('');
    setNewPrice('');
    setNewCategory('Apparel');
    setNewDescription('');
    setNewImageUrl('');
    setNewMinOrder('1 pc');
    setShowAddModal(false);
  };

  const openOrderModal = (product: StoreProduct) => {
    setOrderingProduct(product);
    setQuantity(1);
    setOrderSuccess(null);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingProduct) return;

    const qty = Math.max(1, Number(quantity) || 1);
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

    const nextOrders = [createdOrder, ...orders];
    setOrders(nextOrders);
    setOrderSuccess(createdOrder);
    setBuyerName('');
    setBuyerContact('');
    setOrderNotes('');

    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
    } catch {
      // Ignore storage write errors
    }
  };

  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <section id="store" className="scroll-mt-28 space-y-6">
      {/* Store Header + Upload Product Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-900 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-purple-400 flex items-center gap-2">
            <FaStore /> CloudMore Marketplace
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Online Store
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse products, upload new items with price &amp; description, or click any item to place an order.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs sm:text-sm font-bold transition shadow-lg shadow-purple-500/20 shrink-0 cursor-pointer"
        >
          <FaPlus /> Upload / Add Product
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Apparel', 'Consignments', 'Accessories'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-purple-500 text-slate-950 border-purple-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search products or descriptions..."
          className="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
        />
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            onClick={() => openOrderModal(product)}
            className="group rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-purple-500/50 overflow-hidden flex flex-col justify-between transition shadow-xl cursor-pointer"
          >
            <div>
              <div className="aspect-[4/3] w-full bg-slate-950 border-b border-slate-800/80 overflow-hidden flex items-center justify-center relative">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="text-center px-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                      {product.category}
                    </span>
                    <p className="text-xs text-slate-500 mt-1">
                      Click to order or upload image
                    </p>
                  </div>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-800 text-[11px] font-semibold text-slate-200">
                  {product.category}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition">
                    {product.title}
                  </h3>
                  <span className="text-sm font-extrabold text-cyan-300 whitespace-nowrap">
                    KES {product.price.toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {product.description}
                </p>
              </div>
            </div>

            <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-slate-800/60">
              <span className="text-[11px] text-slate-400">
                Min order: {product.minOrder || '1 pc'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/15 group-hover:bg-purple-500 text-purple-300 group-hover:text-slate-950 text-xs font-bold transition">
                <FaBagShopping /> Order Now
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Orders Placed on This Browser */}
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

      {/* Add / Upload Product Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleAddProduct}
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Upload / Add Product</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              >
                <FaXmark />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Oversized Cargo Hoodie"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Price (KES)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="2500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as 'Apparel' | 'Consignments' | 'Accessories')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  <option value="Apparel">Apparel</option>
                  <option value="Consignments">Consignments</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Describe fabric, condition, sizing, or consignment details..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Upload Image File or Paste Image URL
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
              />
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://... (optional if file uploaded)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              Publish Product to Store
            </button>
          </form>
        </div>
      )}

      {/* Click-to-Order Modal */}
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
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {orderingProduct.title}
                </h3>
                <p className="text-xs font-bold text-cyan-300 mt-1">
                  KES {orderingProduct.price.toLocaleString()} each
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
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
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
                  className="w-full py-3 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer"
                >
                  Confirm Order
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
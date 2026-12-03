'use client';

import { AdminCloudMoreOrder, AdminCloudMoreProduct } from '../../types';

type CloudMoreStorePanelProps = {
  products: AdminCloudMoreProduct[];
  orders: AdminCloudMoreOrder[];
  storeMessage: string;
  storeError: string;
  submittingProduct: boolean;
  title: string;
  price: string;
  category: 'Apparel' | 'Consignments' | 'Accessories';
  subCategory: string;
  description: string;
  imageUrl: string;
  itemsRemaining: string;
  minOrder: string;
  editingId: string | null;
  editPrice: string;
  editItemsRemaining: string;
  editDescription: string;
  editSubCategory: string;
  editImageUrl: string;
  onTitleChange: (val: string) => void;
  onPriceChange: (val: string) => void;
  onCategoryChange: (val: 'Apparel' | 'Consignments' | 'Accessories') => void;
  onSubCategoryChange: (val: string) => void;
  onDescriptionChange: (val: string) => void;
  onImageUrlChange: (val: string) => void;
  onItemsRemainingChange: (val: string) => void;
  onMinOrderChange: (val: string) => void;
  onProductImageFile: (file: File | undefined, onSuccessUrl: (url: string) => void) => void;
  onCreateProduct: (e: React.FormEvent) => void;
  onRefresh: () => void;
  onStartEdit: (prod: AdminCloudMoreProduct) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: string) => void;
  onDeleteProduct: (id: string, prodTitle: string) => void;
  onEditPriceChange: (val: string) => void;
  onEditItemsRemainingChange: (val: string) => void;
  onEditDescriptionChange: (val: string) => void;
  onEditSubCategoryChange: (val: string) => void;
  onEditImageUrlChange: (val: string) => void;
};

export default function CloudMoreStorePanel({
  products,
  orders,
  storeMessage,
  storeError,
  submittingProduct,
  title,
  price,
  category,
  subCategory,
  description,
  imageUrl,
  itemsRemaining,
  minOrder,
  editingId,
  editPrice,
  editItemsRemaining,
  editDescription,
  editSubCategory,
  editImageUrl,
  onTitleChange,
  onPriceChange,
  onCategoryChange,
  onSubCategoryChange,
  onDescriptionChange,
  onImageUrlChange,
  onItemsRemainingChange,
  onMinOrderChange,
  onProductImageFile,
  onCreateProduct,
  onRefresh,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteProduct,
  onEditPriceChange,
  onEditItemsRemainingChange,
  onEditDescriptionChange,
  onEditSubCategoryChange,
  onEditImageUrlChange,
}: CloudMoreStorePanelProps) {
  return (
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

      <form
        onSubmit={onCreateProduct}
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
              onChange={(e) => onTitleChange(e.target.value)}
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
              onChange={(e) => onPriceChange(e.target.value)}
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
                onCategoryChange(e.target.value as 'Apparel' | 'Consignments' | 'Accessories')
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
              onChange={(e) => onSubCategoryChange(e.target.value)}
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
              onChange={(e) => onItemsRemainingChange(e.target.value)}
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
              onChange={(e) => onMinOrderChange(e.target.value)}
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
                onProductImageFile(e.target.files?.[0], (url) => onImageUrlChange(url))
              }
              className="block w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white mb-1.5"
            />
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => onImageUrlChange(e.target.value)}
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
            onChange={(e) => onDescriptionChange(e.target.value)}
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

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Published Products ({products.length})
          </h3>
          <button
            type="button"
            onClick={onRefresh}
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
                            onClick={() => onSaveEdit(prod.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={onCancelEdit}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onStartEdit(prod)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Edit Price / Stock / Info
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(prod.id, prod.title)}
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
                          onChange={(e) => onEditPriceChange(e.target.value)}
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Items Remaining
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editItemsRemaining}
                          onChange={(e) => onEditItemsRemainingChange(e.target.value)}
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Sub-Category
                        </label>
                        <input
                          type="text"
                          value={editSubCategory}
                          onChange={(e) => onEditSubCategoryChange(e.target.value)}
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
                            onProductImageFile(e.target.files?.[0], (url) =>
                              onEditImageUrlChange(url)
                            )
                          }
                          className="block w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white mb-1.5"
                        />
                        <input
                          type="text"
                          value={editImageUrl}
                          onChange={(e) => onEditImageUrlChange(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-400 mb-1">Description</label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => onEditDescriptionChange(e.target.value)}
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
  );
}
'use client';

import { useEffect, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  CATEGORY_LABELS,
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_CATEGORIES,
  VENETIA_STORAGE_KEY,
  type VenetiaCategory,
  type VenetiaListing,
  type VenetiaPlatform,
} from '@/lib/venetiaCatalog';

const ALL_PLATFORMS: VenetiaPlatform[] = ['Android', 'iOS', 'Windows', 'macOS', 'Web'];
const ADMIN_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function AdminVenetiaPage() {
  const [adminToggle, setAdminToggle] = useState<'cloudmo' | 'venetia'>('venetia');
  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_VENETIA_LISTINGS[0].id);

  const [category, setCategory] = useState<VenetiaCategory>('apps');
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('✈️');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [priceKes, setPriceKes] = useState('650');
  const [billing, setBilling] = useState('Monthly seat');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [platforms, setPlatforms] = useState<VenetiaPlatform[]>(['Android', 'iOS']);
  const [installStepsText, setInstallStepsText] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const loadIntoForm = (item: VenetiaListing) => {
    setSelectedId(item.id);
    setCategory(item.category);
    setName(item.name);
    setLogo(item.logo);
    setImageUrl(item.imageUrl ?? '');
    setPriceKes(String(item.priceKes));
    setBilling(item.billing);
    setShortDesc(item.shortDesc);
    setDescription(item.description);
    setPlatforms(item.platforms);
    setInstallStepsText(item.installSteps.join('\n'));
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VENETIA_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as VenetiaListing[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setListings(parsed);
          loadIntoForm(parsed[0]);
          return;
        }
      }
    } catch {
      // Keep defaults
    }
    loadIntoForm(DEFAULT_VENETIA_LISTINGS[0]);
  }, []);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setSavedNotice('Pick an image under 2 MB so browser storage stays healthy.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const togglePlatform = (platform: VenetiaPlatform) => {
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `item-${Date.now()}`;

    const updatedItem: VenetiaListing = {
      id: selectedId || `venetia-${Date.now()}`,
      slug,
      category,
      name: name.trim(),
      logo: logo.trim() || '✨',
      imageUrl: imageUrl.trim() || null,
      priceKes: Math.max(0, Number(priceKes) || 0),
      billing: billing.trim() || 'Seat',
      shortDesc: shortDesc.trim(),
      description: description.trim(),
      platforms: platforms.length > 0 ? platforms : ['Web'],
      installSteps: installStepsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      deliveryNote: 'Delivered to WhatsApp, Telegram username, or Email.',
    };

    const next = listings.some((item) => item.id === updatedItem.id)
      ? listings.map((item) => (item.id === updatedItem.id ? updatedItem : item))
      : [updatedItem, ...listings];

    setListings(next);
    setSelectedId(updatedItem.id);
    window.localStorage.setItem(VENETIA_STORAGE_KEY, JSON.stringify(next));
    setSavedNotice(`Saved "${updatedItem.name}" under Venetia (${CATEGORY_LABELS[category].title}).`);
  };

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: ADMIN_COLORS[0] }}
    >
      <SiteHeader
        initials="MU"
        nameFirst="Mr. Universe"
        nameSecond="Admin"
        accent="amber"
        backHref="/admin"
        backLabel="Admin Hub"
        cta={{ href: '/mr-universe/venetia/apps', label: 'View Venetia Apps' }}
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${ADMIN_COLORS[0]}, ${ADMIN_COLORS[1]}, ${ADMIN_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              Mr. Universe <span className="text-amber-400">Admin Home</span>
            </h1>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAdminToggle('cloudmo')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  adminToggle === 'cloudmo'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/30 text-white border-white/15'
                }`}
              >
                CloudMo Admin
              </button>
              <button
                type="button"
                onClick={() => setAdminToggle('venetia')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  adminToggle === 'venetia'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/30 text-white border-white/15'
                }`}
              >
                Venetia Admin
              </button>
            </div>
          </div>

          {adminToggle === 'cloudmo' ? (
            <section className="rounded-2xl bg-black/35 border border-white/15 p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-white">CloudMo Admin Home</h2>
                <p className="text-xs text-white/70">
                  Manage streaming titles, posters, and viewer requests.
                </p>
              </div>
              <a
                href="/admin/mr-universe"
                className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
              >
                Open CloudMo Console &rarr;
              </a>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <form
                onSubmit={handleSave}
                className="lg:col-span-3 rounded-2xl bg-black/35 border border-white/15 p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as VenetiaCategory)}
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  >
                    {VENETIA_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat].title}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="App / item name"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={logo}
                    onChange={(e) => setLogo(e.target.value)}
                    placeholder="Fallback emoji"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={priceKes}
                    onChange={(e) => setPriceKes(e.target.value)}
                    placeholder="Price (KES)"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={billing}
                    onChange={(e) => setBilling(e.target.value)}
                    placeholder="Billing / term"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-white/15 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-amber-300">
                      Upload App Image (or paste URL)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="text-[11px] text-white/80"
                    />
                  </div>
                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or uploaded image data"
                    className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                </div>

                <input
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  placeholder="Short card description"
                  className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />

                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Full description & details"
                  className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />

                <div className="flex flex-wrap gap-2">
                  {ALL_PLATFORMS.map((platform) => {
                    const active = platforms.includes(platform);
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-950/70 text-white border-white/15'
                        }`}
                      >
                        {platform}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  rows={4}
                  value={installStepsText}
                  onChange={(e) => setInstallStepsText(e.target.value)}
                  placeholder="How to install (one step per line)"
                  className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />

                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer"
                >
                  Save Venetia App
                </button>

                {savedNotice && (
                  <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2 text-xs text-emerald-100">
                    {savedNotice}
                  </p>
                )}
              </form>

              <div className="lg:col-span-2 rounded-2xl bg-black/35 border border-white/15 p-5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(`venetia-${Date.now()}`);
                    setName('');
                    setImageUrl('');
                    setShortDesc('');
                    setDescription('');
                    setInstallStepsText('');
                  }}
                  className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-2 text-xs font-bold cursor-pointer"
                >
                  + New Venetia App
                </button>

                {listings.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadIntoForm(item)}
                    className={`w-full text-left rounded-xl border p-3 cursor-pointer ${
                      selectedId === item.id
                        ? 'bg-amber-400/15 border-amber-400'
                        : 'bg-slate-950/60 border-white/10'
                    }`}
                  >
                    <p className="text-sm font-bold text-white">
                      {item.logo} {item.name}
                    </p>
                    <p className="text-[11px] text-white/65">
                      {CATEGORY_LABELS[item.category].title} &bull; KES {item.priceKes}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <SiteFooter name="Mr. Universe Admin" background={ADMIN_COLORS[2]} />
    </div>
  );
}

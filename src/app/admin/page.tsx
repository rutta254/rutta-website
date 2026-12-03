'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ADMIN_SLIDES, AdminSectionId, MAX_INLINE_IMAGE_BYTES } from './types';
import AdminHeaderBar from './components/AdminHeaderBar';
import AdminSessionSlides from './components/AdminSessionSlides';
import ClientSessionBanner from './components/ClientSessionBanner';
import AdminFooterBar from './components/AdminFooterBar';
import { useCloudMoreAdmin } from './components/cloudmore/useCloudMoreAdmin';
import CloudMoreSlidesPanel from './components/cloudmore/CloudMoreSlidesPanel';
import CloudMoreStorePanel from './components/cloudmore/CloudMoreStorePanel';

type SessionToggleMode = 'admin' | 'client';

const USERNAME_STORAGE_KEY = 'rutta_admin_username_v1';
const AVATAR_STORAGE_KEY = 'rutta_admin_avatar_v1';

function formatTimer(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((val) => String(val).padStart(2, '0')).join(':');
}

export default function AdminLandingPage() {
  const sessionHook = useSession();
  const session = sessionHook?.data ?? null;

  const [username, setUsername] = useState('the Sub-Saharan');
  const [usernameInput, setUsernameInput] = useState('the Sub-Saharan');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [sessionMode, setSessionMode] = useState<SessionToggleMode>('admin');
  const [clientTargetHref, setClientTargetHref] = useState('/hub');
  const [selectedSection, setSelectedSection] = useState<AdminSectionId | null>('cloudmore');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [notice, setNotice] = useState('');

  const cm = useCloudMoreAdmin();

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const savedUsername = localStorage.getItem(USERNAME_STORAGE_KEY);
      if (savedUsername) {
        setUsername(savedUsername);
        setUsernameInput(savedUsername);
      }
      const savedAvatar = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (savedAvatar) {
        setAvatarUrl(savedAvatar);
      } else if (session?.user?.image) {
        setAvatarUrl(session.user.image);
      }
    } catch {
      if (session?.user?.image) {
        setAvatarUrl(session.user.image);
      }
    }
  }, [session?.user?.image]);

  const handleSaveUsername = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = usernameInput.trim();
    if (!cleaned) return;
    setUsername(cleaned);
    try {
      localStorage.setItem(USERNAME_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage errors
    }
    setNotice(`Admin username set to "${cleaned}".`);
  };

  const handleAvatarChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('Please select a valid image file for your profile picture.');
      return;
    }
    if (file.size > MAX_INLINE_IMAGE_BYTES) {
      setNotice('Profile picture must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        try {
          localStorage.setItem(AVATAR_STORAGE_KEY, reader.result);
        } catch {
          // Ignore storage errors
        }
        setNotice('Profile picture updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const sessionUser = session?.user as
    | { id?: string; clientNumber?: string; email?: string | null }
    | undefined;
  const userId = sessionUser?.clientNumber || sessionUser?.id || 'RG000';
  const formattedTimer = formatTimer(elapsedSeconds);
  const activeSlideMeta = ADMIN_SLIDES.find((item) => item.id === selectedSection);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl mx-auto w-full space-y-6">
        <AdminHeaderBar
          userId={userId}
          username={username}
          usernameInput={usernameInput}
          avatarUrl={avatarUrl}
          email={sessionUser?.email}
          onUsernameInputChange={setUsernameInput}
          onSaveUsername={handleSaveUsername}
          onAvatarChange={handleAvatarChange}
        />

        <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                Admin Landing Hub
              </span>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Welcome Mr. Universe
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Signed in as <span className="text-white font-semibold">{username}</span> ({userId}).
                Switch between Admin Session and Client Session without logging in again.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSessionMode('admin')}
                className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  sessionMode === 'admin'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/20'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                Admin Session
              </button>

              <button
                type="button"
                onClick={() => setSessionMode('client')}
                className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  sessionMode === 'client'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-lg shadow-emerald-400/20'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                View as Client
              </button>
            </div>
          </div>

          {notice && (
            <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 text-xs font-medium text-cyan-200">
              {notice}
            </div>
          )}

          {sessionMode === 'client' ? (
            <ClientSessionBanner
              username={username}
              userId={userId}
              clientTargetHref={clientTargetHref}
              onSelectClientTarget={setClientTargetHref}
            />
          ) : (
            <AdminSessionSlides
              selectedSection={selectedSection}
              onSelectSection={setSelectedSection}
            />
          )}
        </section>

        {sessionMode === 'admin' && activeSlideMeta && activeSlideMeta.id !== 'cloudmore' && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className={`text-xs font-bold uppercase tracking-wider ${activeSlideMeta.accentText}`}>
                Selected Section
              </span>
              <h2 className="text-xl font-extrabold text-white mt-0.5">{activeSlideMeta.title}</h2>
              <p className="text-xs text-slate-400 mt-1">{activeSlideMeta.subtitle}</p>
            </div>
            <a
              href={activeSlideMeta.href}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${activeSlideMeta.accentBtn}`}
            >
              Go to {activeSlideMeta.title} &rarr;
            </a>
          </section>
        )}

        {sessionMode === 'admin' && selectedSection === 'cloudmore' && (
          <div className="space-y-6">
            <CloudMoreSlidesPanel
              slides={cm.slides}
              statusMessage={cm.statusMessage}
              slideError={cm.slideError}
              savingPlatform={cm.savingPlatform}
              onUpdateSlideState={cm.updateSlideState}
              onFileUpload={cm.handleFileUpload}
              onSaveUrls={cm.handleSaveUrls}
              onResetAnimation={cm.handleResetAnimation}
            />

            <CloudMoreStorePanel
              products={cm.products}
              orders={cm.orders}
              storeMessage={cm.storeMessage}
              storeError={cm.storeError}
              submittingProduct={cm.submittingProduct}
              title={cm.title}
              price={cm.price}
              category={cm.category}
              subCategory={cm.subCategory}
              description={cm.description}
              imageUrl={cm.imageUrl}
              itemsRemaining={cm.itemsRemaining}
              minOrder={cm.minOrder}
              editingId={cm.editingId}
              editPrice={cm.editPrice}
              editItemsRemaining={cm.editItemsRemaining}
              editDescription={cm.editDescription}
              editSubCategory={cm.editSubCategory}
              editImageUrl={cm.editImageUrl}
              onTitleChange={cm.setTitle}
              onPriceChange={cm.setPrice}
              onCategoryChange={cm.setCategory}
              onSubCategoryChange={cm.setSubCategory}
              onDescriptionChange={cm.setDescription}
              onImageUrlChange={cm.setImageUrl}
              onItemsRemainingChange={cm.setItemsRemaining}
              onMinOrderChange={cm.setMinOrder}
              onProductImageFile={cm.handleProductImageFile}
              onCreateProduct={cm.handleCreateProduct}
              onRefresh={cm.loadStoreData}
              onStartEdit={cm.startEditingProduct}
              onCancelEdit={() => cm.setEditingId(null)}
              onSaveEdit={cm.handleSaveProductEdit}
              onDeleteProduct={cm.handleDeleteProduct}
              onEditPriceChange={cm.setEditPrice}
              onEditItemsRemainingChange={cm.setEditItemsRemaining}
              onEditDescriptionChange={cm.setEditDescription}
              onEditSubCategoryChange={cm.setEditSubCategory}
              onEditImageUrlChange={cm.setEditImageUrl}
            />
          </div>
        )}
      </div>

      <AdminFooterBar formattedTimer={formattedTimer} />
    </div>
  );
}
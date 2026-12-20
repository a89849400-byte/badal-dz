import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Gift,
  ImagePlus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CategoryId,
  Condition,
  Listing,
  ListingType,
} from '../types/marketplace';
import { CATEGORIES } from '../data/categories';
import { WILAYAS, getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { MorphModal } from './MorphModal';
import { ListingCard } from './ListingCard';

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function PostAdWizardModal() {
  const { t, lang, isRtl, pick } = useLanguage();
  const { currentUser } = useAuth();
  const {
    wizardOpen,
    editingListing,
    closeWizard,
    createListing,
    updateListing,
  } = useMarketplace();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [type, setType] = useState<ListingType>('both');
  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('phones');
  const [condition, setCondition] = useState<Condition>('like_new');
  const [priceDzd, setPriceDzd] = useState('');
  const [exchangeFor, setExchangeFor] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [communeIndex, setCommuneIndex] = useState(0);
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!wizardOpen) return;
    setErrorMsg('');
    setStep(1);
    if (editingListing) {
      setType(editingListing.type);
      setImages(editingListing.images);
      setTitle(pick(editingListing.titleAr, editingListing.titleFr));
      setCategory(editingListing.category);
      setCondition(editingListing.condition);
      setPriceDzd(editingListing.priceDzd ? String(editingListing.priceDzd) : '');
      setExchangeFor(
        pick(editingListing.exchangeForAr ?? '', editingListing.exchangeForFr ?? '')
      );
      setWilayaCode(editingListing.wilayaCode);
      const w = getWilayaByCode(editingListing.wilayaCode);
      const cIdx = w?.communes.findIndex(
        (c) => c.nameAr === editingListing.communeAr || c.nameFr === editingListing.communeFr
      );
      setCommuneIndex(cIdx && cIdx >= 0 ? cIdx : 0);
      setDescription(pick(editingListing.descriptionAr, editingListing.descriptionFr));
    } else {
      setType('both');
      setImages([]);
      setTitle('');
      setCategory('phones');
      setCondition('like_new');
      setPriceDzd('');
      setExchangeFor('');
      setWilayaCode('16');
      setCommuneIndex(0);
      setDescription('');
    }
  }, [wizardOpen, editingListing, pick]);

  const selectedWilaya = getWilayaByCode(wilayaCode) ?? WILAYAS[15];
  const selectedCommune = selectedWilaya.communes[communeIndex] ?? selectedWilaya.communes[0];

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const remaining = Math.max(0, 4 - images.length);
    const compressed = await Promise.all(
      files.slice(0, remaining).map((f) => compressImageToDataUrl(f))
    );
    setImages((prev) => [...prev, ...compressed].slice(0, 4));
  };

  const handleNext = () => {
    setErrorMsg('');
    if (step === 2 && title.trim().length < 3) {
      setErrorMsg(t.wizardErrorTitle);
      return;
    }
    if (
      step === 3 &&
      (type === 'sale' || type === 'both') &&
      (!Number(priceDzd) || Number(priceDzd) <= 0)
    ) {
      setErrorMsg(t.wizardErrorPrice);
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      const numericPrice = type === 'sale' || type === 'both' ? Number(priceDzd) : undefined;
      if (editingListing) {
        await updateListing(editingListing.id, {
          titleAr: title.trim(),
          titleFr: title.trim(),
          descriptionAr: description.trim(),
          descriptionFr: description.trim(),
          category,
          type,
          condition,
          priceDzd: numericPrice,
          exchangeForAr: type === 'exchange' || type === 'both' ? exchangeFor.trim() : undefined,
          exchangeForFr: type === 'exchange' || type === 'both' ? exchangeFor.trim() : undefined,
          wilayaCode,
          communeAr: selectedCommune.nameAr,
          communeFr: selectedCommune.nameFr,
          images: images.length > 0 ? images : editingListing.images,
        });
      } else {
        await createListing({
          title: title.trim(),
          description: description.trim() || title.trim(),
          category,
          type,
          condition,
          priceDzd: numericPrice,
          exchangeFor: exchangeFor.trim(),
          wilayaCode,
          communeAr: selectedCommune.nameAr,
          communeFr: selectedCommune.nameFr,
          images,
          lang,
        });
      }
      closeWizard();
    } finally {
      setSaving(false);
    }
  };

  const previewListing: Listing = {
    id: 'preview',
    ownerId: currentUser?.id ?? 'preview-user',
    titleAr: title.trim() || t.wizardTitlePlaceholder,
    titleFr: title.trim() || t.wizardTitlePlaceholder,
    descriptionAr: description,
    descriptionFr: description,
    category,
    type,
    condition,
    priceDzd: type === 'sale' || type === 'both' ? Number(priceDzd) || 0 : undefined,
    exchangeForAr: exchangeFor,
    exchangeForFr: exchangeFor,
    wilayaCode,
    communeAr: selectedCommune.nameAr,
    communeFr: selectedCommune.nameFr,
    images:
      images.length > 0 ? images : [`${import.meta.env.BASE_URL}images/oak_desk.webp`],
    status: 'active',
    views: 0,
    createdAt: new Date().toISOString(),
    seller: currentUser ?? {
      id: 'preview-user',
      nameAr: 'عضو بدّل',
      nameFr: 'Membre BadalDZ',
      initials: 'DZ',
      avatarColor: 'bg-emerald-600',
      phone: '',
      wilayaCode,
      verifiedPhone: false,
      verifiedId: false,
      rating: 5,
      reviewCount: 0,
      responseRate: 100,
      memberSince: '2026',
      completedDeals: 0,
    },
  };

  const stepLabels = [t.wizardStep1, t.wizardStep2, t.wizardStep3, t.wizardStep4];

  return (
    <MorphModal
      open={wizardOpen}
      onClose={closeWizard}
      title={editingListing ? t.wizardTitleEdit : t.wizardTitleNew}
      size="lg"
    >
      <div className="p-5 sm:p-6 space-y-6">
        {/* Stepper */}
        <div className="grid grid-cols-4 gap-2">
          {stepLabels.map((label, idx) => {
            const s = idx + 1;
            const active = s === step;
            const done = s < step;
            return (
              <div key={label} className="space-y-1.5 text-center">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      done || active ? 'w-full bg-emerald-600' : 'w-0'
                    }`}
                  />
                </div>
                <p
                  className={`truncate text-[11px] font-bold ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : done
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-slate-400'
                  }`}
                >
                  {label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: isRtl ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isRtl ? 16 : -16 }}
            transition={{ duration: 0.2 }}
            className="min-h-[260px]"
          >
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {t.wizardStep1Desc}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: 'sale' as const,
                        title: t.typeSale,
                        desc: t.wizardTypeSaleDesc,
                        icon: <ShoppingBag className="h-5 w-5" />,
                        tone: 'emerald',
                      },
                      {
                        id: 'exchange' as const,
                        title: t.typeExchange,
                        desc: t.wizardTypeExchangeDesc,
                        icon: <ArrowLeftRight className="h-5 w-5" />,
                        tone: 'amber',
                      },
                      {
                        id: 'both' as const,
                        title: t.typeBoth,
                        desc: t.wizardTypeBothDesc,
                        icon: <Sparkles className="h-5 w-5" />,
                        tone: 'slate',
                      },
                      {
                        id: 'free' as const,
                        title: t.typeFree,
                        desc: t.wizardTypeFreeDesc,
                        icon: <Gift className="h-5 w-5" />,
                        tone: 'teal',
                      },
                    ]
                  ).map((opt) => {
                    const active = type === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setType(opt.id)}
                        className={`flex items-start gap-3.5 rounded-3xl p-4 text-start border-2 transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-500/10 shadow-sm'
                            : 'border-slate-900/6 dark:border-white/10 bg-white/50 dark:bg-slate-900/40 hover:border-emerald-500/40'
                        }`}
                      >
                        <span
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900/6 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt.icon}
                        </span>
                        <div className="space-y-1">
                          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {opt.title}
                          </p>
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                {/* Drag & Drop Photo Uploader */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.wizardPhotosLabel}
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      void handleFiles(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed p-5 text-center transition-colors ${
                      dragging
                        ? 'border-emerald-500 bg-emerald-500/12'
                        : 'border-slate-400/40 bg-white/40 dark:bg-slate-900/35 hover:border-emerald-500/60'
                    }`}
                  >
                    <ImagePlus className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {t.wizardDropHint}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.wizardDropSub}
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => void handleFiles(e.target.files)}
                    />
                  </div>

                  {images.length > 0 && (
                    <div className="grid grid-cols-4 gap-2.5 pt-1">
                      {images.map((src, idx) => (
                        <div
                          key={`${idx}-${src.slice(0, 24)}`}
                          className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-900/10 dark:border-white/10"
                        >
                          <img src={src} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove"
                            className="absolute top-1 end-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/75 text-white opacity-90 hover:bg-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label htmlFor="wizard-title" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.wizardTitleLabel}
                  </label>
                  <input
                    id="wizard-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t.wizardTitlePlaceholder}
                    className="w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Category & Condition */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-cat" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardCategoryLabel}
                    </label>
                    <select
                      id="wizard-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CategoryId)}
                      className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {pick(c.nameAr, c.nameFr)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-cond" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardConditionLabel}
                    </label>
                    <select
                      id="wizard-cond"
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as Condition)}
                      className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="new">{t.condNew}</option>
                      <option value="like_new">{t.condLikeNew}</option>
                      <option value="good">{t.condGood}</option>
                      <option value="fair">{t.condFair}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                {(type === 'sale' || type === 'both') && (
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-price" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardPriceLabel}
                    </label>
                    <div className="relative">
                      <input
                        id="wizard-price"
                        type="number"
                        min={1}
                        value={priceDzd}
                        onChange={(e) => setPriceDzd(e.target.value)}
                        placeholder={t.wizardPricePlaceholder}
                        className="font-num w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                      />
                      <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                        {t.currency}
                      </span>
                    </div>
                  </div>
                )}

                {(type === 'exchange' || type === 'both') && (
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-swap" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardExchangeForLabel}
                    </label>
                    <input
                      id="wizard-swap"
                      type="text"
                      value={exchangeFor}
                      onChange={(e) => setExchangeFor(e.target.value)}
                      placeholder={t.wizardExchangeForPlaceholder}
                      className="w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-wilaya" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardWilayaLabel}
                    </label>
                    <select
                      id="wizard-wilaya"
                      value={wilayaCode}
                      onChange={(e) => {
                        setWilayaCode(e.target.value);
                        setCommuneIndex(0);
                      }}
                      className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                    >
                      {WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} - {pick(w.nameAr, w.nameFr)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-commune" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.wizardCommuneLabel}
                    </label>
                    <select
                      id="wizard-commune"
                      value={communeIndex}
                      onChange={(e) => setCommuneIndex(Number(e.target.value))}
                      className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/75 px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500"
                    >
                      {selectedWilaya.communes.map((c, idx) => (
                        <option key={c.nameFr} value={idx}>
                          {pick(c.nameAr, c.nameFr)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wizard-desc" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.wizardDescLabel}
                  </label>
                  <textarea
                    id="wizard-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.wizardDescPlaceholder}
                    className="w-full rounded-2xl bg-white/70 dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/15 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col items-center gap-4">
                <p className="text-center text-sm font-medium text-slate-600 dark:text-slate-300">
                  {t.wizardPreviewNote}
                </p>
                <div className="w-full max-w-[310px]">
                  <ListingCard listing={previewListing} previewMode />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {errorMsg && (
          <p className="rounded-xl bg-rose-500/12 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-900/8 dark:border-white/10 pt-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep((s) => s - 1);
              }}
              className="flex items-center gap-1.5 rounded-full liquid-glass-subtle px-5 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {isRtl ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
              <span>{t.wizardBack}</span>
            </button>
          ) : (
            <span />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
            >
              <span>{t.wizardNext}</span>
              {isRtl ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handlePublish()}
              disabled={saving}
              className="flex items-center gap-2 rounded-full bg-emerald-600 px-7 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{editingListing ? t.wizardSaveChanges : t.wizardPublish}</span>
            </button>
          )}
        </div>
      </div>
    </MorphModal>
  );
}

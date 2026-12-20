import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Building2,
  Car,
  ChevronDown,
  Laptop,
  LayoutGrid,
  MapPin,
  Refrigerator,
  Search,
  Shirt,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import type { Category, CategoryId } from '../types/marketplace';
import { CATEGORIES } from '../data/categories';
import { WILAYAS, getWilayaByCode } from '../data/wilayas';
import { useLanguage } from '../context/LanguageContext';

interface HeroSearchProps {
  query: string;
  onQueryChange: (q: string) => void;
  wilayaCode: string;
  onWilayaChange: (code: string) => void;
  category: 'all' | CategoryId;
  onCategoryChange: (cat: 'all' | CategoryId) => void;
  categoryCounts: Record<string, number>;
}

function CategoryIcon({ icon, className }: { icon: Category['icon']; className?: string }) {
  switch (icon) {
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'armchair':
      return <Armchair className={className} />;
    case 'shirt':
      return <Shirt className={className} />;
    case 'refrigerator':
      return <Refrigerator className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
  }
}

export function HeroSearch({
  query,
  onQueryChange,
  wilayaCode,
  onWilayaChange,
  category,
  onCategoryChange,
  categoryCounts,
}: HeroSearchProps) {
  const { t, lang, pick } = useLanguage();
  const [wilayaOpen, setWilayaOpen] = useState(false);
  const [wilayaFilter, setWilayaFilter] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setWilayaOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filteredWilayas = useMemo(() => {
    const q = wilayaFilter.trim().toLowerCase();
    if (!q) return WILAYAS;
    return WILAYAS.filter(
      (w) =>
        w.code.includes(q) ||
        w.nameAr.includes(q) ||
        w.nameFr.toLowerCase().includes(q)
    );
  }, [wilayaFilter]);

  const selectedWilaya = wilayaCode ? getWilayaByCode(wilayaCode) : undefined;
  const wilayaButtonLabel = selectedWilaya
    ? `${selectedWilaya.code} · ${pick(selectedWilaya.nameAr, selectedWilaya.nameFr)}`
    : t.allWilayas;

  return (
    <section className="pt-24 sm:pt-28 pb-6 space-y-6">
      {/* Editorial Hero Header */}
      <div className="mx-auto max-w-3xl text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.2] text-slate-900 dark:text-white">
          {t.heroTitle}
        </h1>
        <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Liquid Smart Search + 58 Wilaya Selector */}
      <div className="relative z-30 mx-auto max-w-4xl rounded-[2rem] liquid-glass-strong p-2 sm:p-2.5 shadow-xl">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* Search Input */}
          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute start-4 h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-full bg-white/60 dark:bg-slate-900/50 py-3.5 ps-12 pe-10 text-sm sm:text-[15px] font-medium text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-slate-900/6 dark:border-white/10 focus:border-emerald-500/60 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label={t.clearSearch}
                className="absolute end-3 flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* 58-Wilaya Searchable Dropdown */}
          <div ref={dropdownRef} className="relative sm:w-64 shrink-0">
            <button
              type="button"
              onClick={() => setWilayaOpen((prev) => !prev)}
              aria-expanded={wilayaOpen}
              className="flex w-full items-center justify-between gap-2 rounded-full bg-white/70 dark:bg-slate-900/60 px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-100 border border-slate-900/6 dark:border-white/10 hover:border-emerald-500/40 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <MapPin className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">{wilayaButtonLabel}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                  wilayaOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {wilayaOpen && (
              <div className="liquid-glass-strong absolute top-full mt-2 inset-x-0 z-50 rounded-3xl p-2 shadow-2xl">
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={wilayaFilter}
                    onChange={(e) => setWilayaFilter(e.target.value)}
                    placeholder={t.searchWilaya}
                    autoFocus
                    className="w-full rounded-2xl bg-white/75 dark:bg-slate-900/70 py-2 ps-9 pe-3 text-xs font-medium text-slate-900 dark:text-white border border-slate-900/8 dark:border-white/10 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <ul className="overscroll-contain-strict max-h-64 overflow-y-auto space-y-0.5 pe-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onWilayaChange('');
                        setWilayaOpen(false);
                        setWilayaFilter('');
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-start text-xs font-bold transition-colors cursor-pointer ${
                        !wilayaCode
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-500/12'
                      }`}
                    >
                      {t.allWilayas}
                    </button>
                  </li>
                  {filteredWilayas.map((w) => {
                    const active = w.code === wilayaCode;
                    return (
                      <li key={w.code}>
                        <button
                          type="button"
                          onClick={() => {
                            onWilayaChange(w.code);
                            setWilayaOpen(false);
                            setWilayaFilter('');
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-500/12'
                          }`}
                        >
                          <span>{lang === 'ar' ? w.nameAr : w.nameFr}</span>
                          <span
                            className={`font-num text-[11px] ${
                              active ? 'text-emerald-100' : 'text-slate-400'
                            }`}
                          >
                            {w.code}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:justify-center sm:flex-wrap">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            category === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md'
              : 'liquid-glass text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>{t.allCategories}</span>
        </button>

        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'liquid-glass text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-300'
              }`}
            >
              <CategoryIcon icon={cat.icon} className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{pick(cat.nameAr, cat.nameFr)}</span>
              {categoryCounts[cat.id] > 0 && (
                <span
                  className={`font-num text-[10px] rounded-full px-1.5 py-0.5 ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-900/6 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {categoryCounts[cat.id]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

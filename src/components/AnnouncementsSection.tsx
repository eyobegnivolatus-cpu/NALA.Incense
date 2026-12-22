import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { NalaAnnouncement, NalaSettings } from '../data/nalaCatalog';
import { normalizeImageUrl } from '../lib/githubSync';

interface AnnouncementsSectionProps {
  announcements: NalaAnnouncement[];
  settings: NalaSettings;
}

function getSafeHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return null;
}

function formatEditorialDate(rawDate: string): string {
  if (!rawDate) return '';
  const parsed = new Date(`${rawDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function AnnouncementMedia({
  imageUrl,
  title,
  category,
  arabicBrand,
  className = '',
  imgClassName = '',
  large = false,
}: {
  imageUrl?: string;
  title: string;
  category: string;
  arabicBrand: string;
  className?: string;
  imgClassName?: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = normalizeImageUrl(imageUrl);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_38%,rgba(223,197,139,0.16),rgba(13,27,66,0.72)_48%,#050B18_92%)] ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-[#DFC58B]/18"
        />
        <div className="relative z-10 flex flex-col items-center px-6 text-center">
          <span
            className={`font-arabic text-[#DFC58B]/90 ${
              large ? 'text-6xl sm:text-7xl' : 'text-4xl'
            }`}
          >
            {arabicBrand}
          </span>
          <span className="mt-3 text-[11px] tracking-[0.22em] text-slate-300/80">
            {category}
          </span>
          <p
            className={`font-display mt-2 max-w-md text-[#F5F0E6]/85 ${
              large ? 'text-2xl sm:text-3xl' : 'text-lg'
            }`}
            style={{ textWrap: 'balance' }}
          >
            {title}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#060C1B] ${className}`}>
      <img
        src={resolved}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover object-center transition-transform duration-700 ease-out ${imgClassName}`}
      />
    </div>
  );
}

export function AnnouncementsSection({
  announcements,
  settings,
}: AnnouncementsSectionProps) {
  const [activeStory, setActiveStory] = useState<NalaAnnouncement | null>(null);

  const published = useMemo(() => {
    const items = announcements.filter((a) => a.published);
    return [...items].sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured)) {
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      }
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [announcements]);

  useEffect(() => {
    if (!activeStory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveStory(null);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeStory]);

  if (published.length === 0) return null;

  const [lead, ...rest] = published;
  const leadHref = getSafeHref(lead.ctaLink);
  const activeHref = getSafeHref(activeStory?.ctaLink);

  return (
    <section
      id="announcements"
      className="relative border-t border-white/12 bg-[#040914] px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-[1240px]">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/12 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#DFC58B]">
              Maison Journal · {settings.location}
            </p>
            <h2
              className="font-display mt-2 text-4xl font-medium text-[#F5F0E6] sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Announcements &amp; Releases
            </h2>
          </div>
          <p className="font-arabic text-xl text-[#DFC58B]/90">
            أحدث الأخبار والإصدارات
          </p>
        </div>

        {/* Lead Featured Editorial Story */}
        <article className="group mt-12 grid grid-cols-1 items-stretch border border-white/14 bg-[#070E20] transition-colors duration-300 hover:border-[#DFC58B]/40 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => setActiveStory(lead)}
            className="relative block text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#DFC58B] lg:col-span-7"
          >
            <AnnouncementMedia
              imageUrl={lead.imageUrl}
              title={lead.title}
              category={lead.category}
              arabicBrand={settings.arabicBrand}
              large
              className="aspect-[16/10] w-full lg:h-full lg:min-h-[460px] lg:aspect-auto"
              imgClassName="group-hover:scale-[1.035]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050B18]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#070E20]/55"
            />
            <div className="pointer-events-none absolute bottom-5 left-6 right-6 flex items-center justify-between text-[11px] tracking-[0.18em] text-[#F5F0E6]/90">
              <span>01 · {lead.featured ? 'Featured Dispatch' : 'Latest Dispatch'}</span>
              <span className="font-arabic text-base text-[#DFC58B]">
                {settings.arabicBrand}
              </span>
            </div>
          </button>

          <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-5 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="tracking-[0.16em] text-[#DFC58B]">
                  {lead.category}
                </span>
                {lead.date && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatEditorialDate(lead.date)}
                    </span>
                  </>
                )}
              </div>

              <h3
                className="font-display mt-5 text-3xl font-medium leading-[1.08] text-[#F5F0E6] sm:text-4xl lg:text-[2.65rem]"
                style={{ textWrap: 'balance' }}
              >
                <button
                  type="button"
                  onClick={() => setActiveStory(lead)}
                  className="text-left transition-colors hover:text-[#DFC58B] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#DFC58B]"
                >
                  {lead.title}
                </button>
              </h3>

              <div className="my-6 h-px w-16 bg-[#DFC58B]/55" aria-hidden="true" />

              {lead.message && (
                <p className="line-clamp-5 text-[15px] leading-[1.75] text-slate-300">
                  {lead.message}
                </p>
              )}
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
              {lead.ctaLabel && leadHref ? (
                <a
                  href={leadHref}
                  target={leadHref.startsWith('http') ? '_blank' : undefined}
                  rel={
                    leadHref.startsWith('http') ? 'noopener noreferrer' : undefined
                  }
                  className="inline-flex h-11 items-center gap-2.5 bg-[#F5F0E6] px-6 text-xs font-semibold tracking-[0.14em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                >
                  <span>{lead.ctaLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveStory(lead)}
                  className="inline-flex h-11 items-center gap-2.5 bg-[#F5F0E6] px-6 text-xs font-semibold tracking-[0.14em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                >
                  <span>Read Story</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {lead.ctaLabel && leadHref && (
                <button
                  type="button"
                  onClick={() => setActiveStory(lead)}
                  className="inline-flex h-11 items-center gap-1.5 text-xs tracking-[0.14em] text-slate-300 underline underline-offset-4 transition-colors hover:text-[#DFC58B]"
                >
                  <span>Full Details</span>
                </button>
              )}
            </div>
          </div>
        </article>

        {/* Secondary Dispatches Grid */}
        {rest.length > 0 && (
          <div
            className={`mt-10 grid grid-cols-1 gap-7 ${
              rest.length === 1 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {rest.map((item, idx) => {
              const href = getSafeHref(item.ctaLink);
              return (
                <article
                  key={item.id}
                  className="group flex flex-col border border-white/12 bg-[#070E20] transition-colors duration-200 hover:border-[#DFC58B]/40"
                >
                  <button
                    type="button"
                    onClick={() => setActiveStory(item)}
                    className="relative block aspect-[16/10] w-full overflow-hidden border-b border-white/10 text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#DFC58B]"
                  >
                    <AnnouncementMedia
                      imageUrl={item.imageUrl}
                      title={item.title}
                      category={item.category}
                      arabicBrand={settings.arabicBrand}
                      className="h-full w-full"
                      imgClassName="group-hover:scale-[1.045]"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate tracking-[0.14em] text-[#DFC58B]">
                          {item.category}
                          {item.date ? ` · ${formatEditorialDate(item.date)}` : ''}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                          {String(idx + 2).padStart(2, '0')}
                        </span>
                      </div>

                      <h3
                        className="font-display mt-3 text-2xl font-medium leading-tight text-[#F5F0E6]"
                        style={{ textWrap: 'balance' }}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveStory(item)}
                          className="text-left transition-colors hover:text-[#DFC58B]"
                        >
                          {item.title}
                        </button>
                      </h3>

                      {item.message && (
                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-300">
                          {item.message}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => setActiveStory(item)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.12em] text-[#F5F0E6] transition-colors hover:text-[#DFC58B]"
                      >
                        <span>Read More</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      {item.ctaLabel && href && (
                        <a
                          href={href}
                          target={href.startsWith('http') ? '_blank' : undefined}
                          rel={
                            href.startsWith('http')
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="inline-flex items-center gap-1 text-xs text-[#DFC58B] underline underline-offset-4 hover:text-white"
                        >
                          <span>{item.ctaLabel}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Editorial Full-Story Reader Modal */}
      {activeStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-modal-title"
          onClick={() => setActiveStory(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060E]/88 p-4 backdrop-blur-md sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border border-white/18 bg-[#070E20] text-[#F5F0E6] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveStory(null)}
              aria-label="Close announcement"
              className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center border border-white/25 bg-[#050B18]/80 text-[#F5F0E6] backdrop-blur-sm transition-colors hover:border-[#DFC58B] hover:text-[#DFC58B]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="overflow-y-auto">
              <AnnouncementMedia
                imageUrl={activeStory.imageUrl}
                title={activeStory.title}
                category={activeStory.category}
                arabicBrand={settings.arabicBrand}
                large
                className="aspect-[16/9] max-h-[460px] w-full border-b border-white/12"
              />

              <div className="p-7 sm:p-10">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="tracking-[0.16em] text-[#DFC58B]">
                    {activeStory.category}
                  </span>
                  {activeStory.date && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatEditorialDate(activeStory.date)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{settings.brand}</span>
                </div>

                <h3
                  id="announcement-modal-title"
                  className="font-display mt-3 text-3xl font-medium leading-[1.1] text-[#F5F0E6] sm:text-5xl"
                  style={{ textWrap: 'balance' }}
                >
                  {activeStory.title}
                </h3>

                <div className="my-6 h-px w-16 bg-[#DFC58B]/55" aria-hidden="true" />

                {activeStory.message && (
                  <p className="max-w-[68ch] whitespace-pre-line text-base leading-[1.8] text-slate-200">
                    {activeStory.message}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/12 pt-6">
                  {activeStory.ctaLabel && activeHref && (
                    <a
                      href={activeHref}
                      target={activeHref.startsWith('http') ? '_blank' : undefined}
                      rel={
                        activeHref.startsWith('http')
                          ? 'noopener noreferrer'
                          : undefined
                      }
                      className="inline-flex h-11 items-center gap-2 bg-[#F5F0E6] px-6 text-xs font-semibold tracking-[0.14em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                    >
                      <span>{activeStory.ctaLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveStory(null)}
                    className="h-11 border border-white/22 px-6 text-xs tracking-[0.14em] text-slate-200 transition-colors hover:border-white hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

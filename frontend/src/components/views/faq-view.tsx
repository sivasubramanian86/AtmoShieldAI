/**
 * @file faq-view.tsx
 * @description Educational Air Quality & Atmospheric Science FAQ View for AtmoShieldAI.
 * Debunks pervasive air pollution myths (e.g. morning walks are healthy in winter, cloth masks protect lungs)
 * and answers common family health questions across categories: Kids & Students, Parents & Home, Elders & Health.
 *
 * @module components/views/faq-view
 * @version 1.2.0
 */

import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Sparkles, BookOpen, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../../i18n';

/**
 * Specification contract for an educational FAQ item.
 */
interface FAQItem {
  /** Unique FAQ identifier. */
  id: string;
  /** Category grouping name (e.g. Kids, Parents, Elders). */
  category: string;
  /** The question prompt asked by citizens. */
  question: string;
  /** In-depth scientific explanation grounded in atmospheric physics and physiology. */
  answer: string;
  /** Optional common myth debunked by this item. */
  mythBusted?: string;
  /** Actionable rule-of-thumb takeaway for families. */
  takeaway: string;
}

/**
 * FAQView Functional Component.
 * Implements an interactive accordion with category filters, myth-busting badges,
 * and plain-language scientific explanations translated across 6 Indic languages.
 *
 * @returns Rendered JSX element for the FAQ view.
 */
export const FAQView: React.FC = () => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [openIds, setOpenIds] = useState<string[]>(['faq-1', 'faq-4', 'faq-7']);

  const filterAllLabel = t.faq?.filterAll || 'All';
  const catKidsLabel = t.faq?.catKids || 'Kids & Students';
  const catParentsLabel = t.faq?.catParents || 'Parents & Home';
  const catEldersLabel = t.faq?.catElders || 'Elders & Health';

  const categories = [filterAllLabel, catKidsLabel, catParentsLabel, catEldersLabel];

  const faqs: FAQItem[] = [
    {
      id: 'faq-1',
      category: catKidsLabel,
      question: t.faq?.q1 || 'Why does the air feel so smoky in the morning, but gets cleaner in the afternoon?',
      answer: t.faq?.a1 || 'Cold morning air traps vehicle emissions near ground level. Around noon, sunshine warms the earth, causing warm air to rise and puncture this lid, dispersing pollutants.',
      takeaway: t.faq?.t1 || 'Rule of thumb: Mornings are for indoor puzzles; sunny afternoons (12 PM - 4 PM) are for outdoor play!',
    },
    {
      id: 'faq-2',
      category: catKidsLabel,
      question: t.faq?.q2 || 'Can I just wear a cool cloth bandana or handkerchief to school?',
      answer: t.faq?.a2 || 'Cloth fabrics only filter about 15% of toxic PM2.5 soot; particles pass straight through the weave into lung alveoli.',
      mythBusted: t.faq?.m2 || 'Cloth masks, dupattas, and scarves do NOT protect against PM2.5 smog.',
      takeaway: t.faq?.t2 || 'Always wear a certified N95, KN95, or FFP2 respirator with the nose-clip pinched snugly.',
    },
    {
      id: 'faq-3',
      category: catKidsLabel,
      question: t.faq?.q3 || 'Does running outside during smog make my lungs stronger like endurance training?',
      answer: t.faq?.a3 || 'No, it causes severe airway inflammation. Mouth breathing during exertion pulls 4 to 5 times more toxic particulates deep into the lungs.',
      takeaway: t.faq?.t3 || 'Save heavy running, cycling, or sports for the afternoon Golden Sun Window.',
    },
    {
      id: 'faq-4',
      category: catParentsLabel,
      question: t.faq?.q4 || 'Can indoor plants like Snake Plant or Areca Palm replace an electric air purifier?',
      answer: t.faq?.a4 || 'Plants absorb trace VOC chemicals but lack the mechanical CFM airflow required to capture fine PM2.5 particulates in a sealed room.',
      mythBusted: t.faq?.m4 || 'Plants cannot filter fine particulate smog (PM2.5).',
      takeaway: t.faq?.t4 || 'Keep plants for green joy, but rely on active filters (like our ₹3,400 Corsi-Rosenthal DIY box) to scrub soot.',
    },
    {
      id: 'faq-5',
      category: catParentsLabel,
      question: t.faq?.q5 || 'Is wet-mopping really effective against winter indoor dust?',
      answer: t.faq?.a5 || 'Dry brooms fling microscopic settled soot back into breathing zones for 4+ hours. Wet microfiber mopping binds and removes the particles safely.',
      takeaway: t.faq?.t5 || 'Never dry-sweep during smog season; wet-mop twice daily with saline water or microfiber.',
    },
    {
      id: 'faq-6',
      category: catParentsLabel,
      question: t.faq?.q6 || 'How do I protect my newborn infant or toddler from indoor air pollution?',
      answer: t.faq?.a6 || 'Babies breathe 2 to 3 times faster per pound of body weight than adults. Create a clean nursery, run air filtration continuously, and avoid incense or mosquito coils.',
      takeaway: t.faq?.t6 || 'Never burn incense or coils indoors during winter smog; keep the nursery sealed with a filter.',
    },
    {
      id: 'faq-7',
      category: catEldersLabel,
      question: t.faq?.q7 || 'I have taken a 6:00 AM morning walk for 40 years. Why is it dangerous to do so now?',
      answer: t.faq?.a7 || 'Between November and January, 6:00 AM is the single most toxic hour due to atmospheric inversion, concentrating pollutants near the ground.',
      takeaway: t.faq?.t7 || 'Reschedule walks to sunny midday hours (12:30 PM – 3:30 PM) when the inversion lid is broken.',
    },
    {
      id: 'faq-8',
      category: catParentsLabel,
      question: t.faq?.q8 || 'Where is the best place to position my room air cleaner?',
      answer: t.faq?.a8 || 'Place the unit centrally away from walls and curtains, elevated 1-2 feet off the ground, with uninterrupted intake on all sides.',
      takeaway: t.faq?.t8 || 'Keep purifier intake clear of obstructions and close windows during operation.',
    },
  ];

  const filteredFaqs =
    selectedCategory === filterAllLabel || selectedCategory === 'All'
      ? faqs
      : faqs.filter((f) => f.category === selectedCategory);

  const toggleFaq = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800/60 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase bg-blue-100 dark:bg-blue-900/80 text-blue-800 dark:text-blue-300 px-2.5 py-0.5 rounded-full border border-blue-300 dark:border-blue-700 font-bold flex items-center gap-1">
                <BookOpen className="h-3.5 w-3.5" />
                Community Air Knowledge
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Zero Technical Jargon</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
              {t.faq?.title || 'Smog FAQs & Myth Busters'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {t.faq?.subtitle || 'Clear, doctor-reviewed answers in simple language for parents, children, and elders.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl shadow-sm shrink-0">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <div className="text-xs">
              <span className="font-black text-slate-900 dark:text-slate-200">8 Core Questions</span>
              <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Doctor Verified • Winter 2026</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`text-xs font-semibold px-4 py-2 rounded-xl transition ${
              selectedCategory === cat || (cat === filterAllLabel && selectedCategory === 'All')
                ? 'bg-cyan-500 text-white shadow-sm shadow-cyan-500/30 font-bold'
                : 'bg-white dark:bg-smog-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-smog-800 hover:bg-slate-50 dark:hover:bg-smog-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* FAQ Accordion List */}
      <div className="space-y-3">
        {(() => {
          const openIdSet = new Set(openIds);
          return filteredFaqs.map((faq) => {
            const isOpen = openIdSet.has(faq.id);

            return (
            <div
              key={faq.id}
              className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-2xl overflow-hidden shadow-sm transition hover:border-slate-300 dark:hover:border-smog-700"
            >
              <button
                onClick={() => toggleFaq(faq.id)}
                className="w-full text-left p-5 flex items-start justify-between gap-4 transition"
              >
                <div className="flex items-start gap-3">
                  <span className="p-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5">
                    <HelpCircle aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                      {faq.category}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-0.5 leading-snug">
                      {faq.question}
                    </h3>
                  </div>
                </div>

                <ChevronDown
                  className={`h-5 w-5 text-slate-400 transition-transform shrink-0 ${
                    isOpen ? 'rotate-180 text-cyan-500' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-0 border-t border-slate-100 dark:border-smog-800/60 mt-1 space-y-3">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-3">
                    {faq.answer}
                  </p>

                  {faq.mythBusted && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 font-medium">
                      <span className="font-bold uppercase tracking-wider font-mono mr-1.5">
                        Myth Busted:
                      </span>
                      {faq.mythBusted}
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-start gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold font-mono mr-1">Doctor Takeaway:</span>
                      {faq.takeaway}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        });
      })()}
      </div>
    </div>
  );
};

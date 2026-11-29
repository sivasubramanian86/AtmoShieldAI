/**
 * @file holistic-bio-defense-guide.tsx
 * @description Holistic Biological Smog Defense Guide for AtmoShieldAI.
 * Formulates evidence-based guidelines covering NASA-backed phytoremediation air-purifying
 * plants, dermatological barrier protection moisturizers (ceramides/squalane), mucosal airway
 * defense (saline rinses/steam), and anti-inflammatory antioxidant dietary protocols.
 *
 * @module components/common/holistic-bio-defense-guide
 * @version 1.2.0
 */

import React, { useState } from 'react';
import {
  Leaf,
  Shield,
  Eye,
  Heart,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Droplets,
  CheckCircle2,
} from 'lucide-react';

/**
 * Specification contract for air-purifying botanical phytoremediation plants.
 */
export interface PlantSpec {
  /** Common English name of the botanical species. */
  name: string;
  /** Binomial scientific classification name. */
  scientific: string;
  /** Recommended indoor placement zone. */
  placement: 'bedroom' | 'living' | 'balcony';
  /** Primary physiological and air-purification benefits. */
  benefits: string;
  /** Horticultural watering and maintenance guidelines. */
  careTip: string;
  /** Target volatile organic compounds and gaseous pollutants filtered. */
  airToxin: string;
  /** Visual emoji representation. */
  icon: string;
}

export const BIO_SHIELD_PLANTS: PlantSpec[] = [
  {
    name: 'Snake Plant (Mother-in-Law’s Tongue)',
    scientific: 'Sansevieria trifasciata',
    placement: 'bedroom',
    benefits: 'Releases pure Oxygen at night via Crassulacean Acid Metabolism (CAM). Ideal for sealed winter bedrooms.',
    careTip: 'Low water requirement; water once every 10–14 days in winter.',
    airToxin: 'Formaldehyde, Nitrogen Oxides, CO2',
    icon: '🌿',
  },
  {
    name: 'Areca Palm (Living Room Humidifier)',
    scientific: 'Dypsis lutescens',
    placement: 'living',
    benefits: 'Transpires up to 1 liter of pure moisture per 24 hours. Counteracts dry, irritating winter smog.',
    careTip: 'Thrives in indirect sunlight; mist leaves weekly to keep stomata clear of dust.',
    airToxin: 'Toluene, Xylene, Acetone',
    icon: '🌴',
  },
  {
    name: 'English Ivy (Balcony Electrostatic Barrier)',
    scientific: 'Hedera helix',
    placement: 'balcony',
    benefits: 'Dense foliage creates a natural micro-baffle on balconies, trapping coarse airborne soot (PM10).',
    careTip: 'Hang along railings or window boxes facing predominant street wind direction.',
    airToxin: 'Particulate soot, Benzene, Airborne mold',
    icon: '🍃',
  },
  {
    name: 'Spider Plant (Safe Nursery Air)',
    scientific: 'Chlorophytum comosum',
    placement: 'bedroom',
    benefits: 'Pet-friendly and non-toxic. Neutralizes household carbon monoxide and kitchen cooking emissions.',
    careTip: 'Fast-growing; handles moderate indoor lighting and fluctuating room temperatures.',
    airToxin: 'Carbon Monoxide, Ethylbenzene',
    icon: '🪴',
  },
  {
    name: 'Holy Basil (Tulsi Outdoor Micro-Shield)',
    scientific: 'Ocimum sanctum',
    placement: 'balcony',
    benefits: 'Releases volatile botanical phytoncides that inhibit airborne bacterial pathogens in cold stagnant smog.',
    careTip: 'Needs morning sunshine; keep in south-facing balcony or near entrance doorway.',
    airToxin: 'Microbial bioaerosols, Sulfur compounds',
    icon: '🌱',
  },
];

/**
 * Props contract for the HolisticBioDefenseGuide component.
 */
interface HolisticBioDefenseGuideProps {
  /** Currently selected urban metropolis city name. */
  city: string;
}

/**
 * HolisticBioDefenseGuide Functional Component.
 * Implements a collapsible biological defense guide synthesizing botanical,
 * dermatological, respiratory, and nutritional protocols for smog resilience.
 *
 * @param props - HolisticBioDefenseGuideProps containing city name.
 * @returns Rendered JSX guide card.
 */
export const HolisticBioDefenseGuide: React.FC<HolisticBioDefenseGuideProps> = ({ city }) => {
  const [activeTab, setActiveTab] = useState<'plants' | 'dermatology' | 'airway' | 'diet'>('plants');
  const [plantFilter, setPlantFilter] = useState<'all' | 'bedroom' | 'living' | 'balcony'>('all');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const filteredPlants =
    plantFilter === 'all'
      ? BIO_SHIELD_PLANTS
      : BIO_SHIELD_PLANTS.filter((p) => p.placement === plantFilter);

  return (
    <div className="bg-white dark:bg-smog-900 border border-slate-200 dark:border-smog-800 rounded-3xl p-6 shadow-sm overflow-hidden transition-all">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-smog-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <Leaf className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                Natural Air & Holistic Smog Shield
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                NASA & AIIMS Protocol
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Phytoremediation plants, dermatological barrier moisturizers, and mucosal defense for {city}.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="self-start sm:self-auto px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-smog-800 hover:bg-slate-200 dark:hover:bg-smog-700 transition flex items-center gap-1.5"
        >
          <span>{isExpanded ? 'Collapse' : 'Explore Guide'}</span>
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-5 space-y-6 animate-fade-in">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-smog-800 pb-3">
            <button
              onClick={() => setActiveTab('plants')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'plants'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-smog-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Leaf className="h-3.5 w-3.5" />
              <span>1. Air-Purifying Plants</span>
            </button>

            <button
              onClick={() => setActiveTab('dermatology')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'dermatology'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-smog-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Shield aria-hidden="true" className="h-3.5 w-3.5" />
              <span>2. Skin Barrier Moisturizers</span>
            </button>

            <button
              onClick={() => setActiveTab('airway')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'airway'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-smog-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>3. Eyes & Nasal Saline Rinse</span>
            </button>

            <button
              onClick={() => setActiveTab('diet')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'diet'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-smog-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>4. Respiratory Nutrition</span>
            </button>
          </div>

          {/* Tab 1: Plants */}
          {activeTab === 'plants' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  NASA Clean Air phytoremediation: specific plants capture fine soot on waxy cuticle surfaces, transpire humidity to soothe dry airways, and release nocturnal oxygen.
                </p>

                {/* Placement Filter */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-smog-800 p-1 rounded-xl">
                  {(['all', 'bedroom', 'living', 'balcony'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setPlantFilter(filter)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg capitalize transition ${
                        plantFilter === filter
                          ? 'bg-white dark:bg-smog-700 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredPlants.map((plant, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-smog-800 bg-slate-50/50 dark:bg-smog-800/40 hover:border-emerald-500/40 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{plant.icon}</span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {plant.placement}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-slate-100 mt-2">
                        {plant.name}
                      </h4>
                      <p className="text-[10px] italic text-slate-400 dark:text-slate-400">
                        {plant.scientific}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                        {plant.benefits}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-smog-700/60 text-[11px] space-y-1">
                      <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Droplets className="h-3 w-3 text-cyan-500" />
                        <span><strong>Care:</strong> {plant.careTip}</span>
                      </div>
                      <div className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3" />
                        <span><strong>Filters:</strong> {plant.airToxin}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Dermatology & Skin Barrier */}
          {activeTab === 'dermatology' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-cyan-50/50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-800/40 space-y-2">
                <div className="text-xl">🧴</div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  1. Occlusive Ceramide Barrier
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Before leaving the house, apply a ceramide- or squalane-based cream. This creates an inert physical lipid film, preventing acidic PM2.5 and nitrogen dioxide from lodging in skin pores.
                </p>
                <div className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Blocks Trans-Epidermal Particulate Loss</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/40 space-y-2">
                <div className="text-xl">🧼</div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  2. Immediate Post-Transit Wash
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Upon returning from outdoors, wash face, hands, and exposed skin with a gentle soap-free cleanser. Do not scrub harshly; dissolve soot particles with lipid-cleansing milk.
                </p>
                <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 flex items-center gap-1">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Removes Polycyclic Aromatic Hydrocarbons</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 space-y-2">
                <div className="text-xl">🛡️</div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  3. Avoid Strong Exfoliants
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Avoid harsh chemical peels or retinoids on high-smog days (AQI &gt; 300). Smog weakens the skin mantle, and harsh exfoliants heighten eczema flare-ups and redness.
                </p>
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Preserves Stratum Corneum Shield</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Airway & Eyes */}
          {activeTab === 'airway' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-800 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">👁️</span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Ocular Smog Rinse (Lubricating Eye Drops)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Winter smog contains sulfur dioxide and ozone that strip the tear film, causing red burning eyes. Use <strong>preservative-free 0.5% Carboxymethylcellulose</strong> drops twice daily to flush micro-grit without causing rebound dryness.
                </p>
                <div className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium">
                  • Wear wrap-around glasses during afternoon outdoor transits to block direct windblown soot.
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-smog-800/40 border border-slate-200 dark:border-smog-800 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">👃</span>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Nasal Mucosal Flush (Isotonic Saline / Jal Neti)
                  </h4>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  The upper nasal turbinates trap the first wave of inhaled PM10 and PM2.5. A gentle evening saline nasal spray or Jal Neti wash removes accumulated soot before it can migrate into bronchial airways overnight.
                </p>
                <div className="text-[11px] text-teal-600 dark:text-teal-400 font-medium">
                  • Always use distilled or boiled-and-cooled water with medical-grade salt for sinus rinses.
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Diet & Anti-Inflammatory */}
          {activeTab === 'diet' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-2">
                <span className="text-2xl">🍋</span>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Antioxidant Vitamin C & E
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Consume Amla (Indian gooseberry), oranges, almonds, and walnuts daily. High serum vitamin C scavenges alveolar free radicals induced by inhaled PM2.5.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-2">
                <span className="text-2xl">🫖</span>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Tulsi, Ginger & Turmeric Brew
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Warm decoction of Tulsi leaves, crushed fresh ginger, black pepper, and curcumin (turmeric) down-regulates pulmonary cytokine inflammation and clears mucus.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-2">
                <span className="text-2xl">🍯</span>
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Natural Jaggery (Gur) Siphon
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Traditional miners’ protocol: A small piece of pure organic jaggery post-exposure stimulates pharyngeal mucus expulsion, helping clear trapped throat particulate residue.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles, Info, ShieldCheck, AlertCircle } from 'lucide-react';
import { DAILY_REFERENCE_VALUES, MICRONUTRIENT_KEYS } from '../../utils/nutritionCalculations';

export default function MicronutrientBreakdown({ totals }) {
  const [expanded, setExpanded] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'minerals' | 'vitamins' | 'macros'

  const micronutrients = totals?.micronutrients || {};
  const coverage = totals?.coverage || {};
  const totalEntries = totals?.entryCount || 0;

  // Additional detailed macros
  const macroDetails = [
    {
      key: 'fiber',
      name: 'Dietary Fiber',
      consumed: totals?.fiber,
      target: DAILY_REFERENCE_VALUES.fiber,
      unit: 'g',
      category: 'macros',
      desc: 'Supports digestive health and steady energy',
    },
    {
      key: 'sugar',
      name: 'Total Sugars',
      consumed: totals?.sugar,
      target: DAILY_REFERENCE_VALUES.sugar,
      unit: 'g',
      category: 'macros',
      isLimit: true,
      desc: 'Recommended upper benchmark for added & free sugars',
    },
    {
      key: 'saturated_fat',
      name: 'Saturated Fat',
      consumed: totals?.saturated_fat,
      target: DAILY_REFERENCE_VALUES.saturated_fat,
      unit: 'g',
      category: 'macros',
      isLimit: true,
      desc: 'Limit to less than 10% of total daily calorie intake',
    },
    {
      key: 'trans_fat',
      name: 'Trans Fat',
      consumed: totals?.trans_fat,
      target: 0,
      unit: 'g',
      category: 'macros',
      isLimit: true,
      desc: 'Keep intake as low as possible',
    },
  ];

  // Build full list of nutrients with their targets and values
  const allNutrients = [
    ...macroDetails,
    ...MICRONUTRIENT_KEYS.map((key) => {
      const ref = DAILY_REFERENCE_VALUES[key];
      return {
        key,
        name: ref?.name || key,
        consumed: micronutrients[key],
        target: ref?.target || 0,
        unit: ref?.unit || '',
        category: ref?.category || 'minerals',
        coverageInfo: coverage[key],
      };
    }),
  ];

  const filteredNutrients = allNutrients.filter((n) => {
    if (activeCategory === 'all') return true;
    return n.category === activeCategory;
  });

  // Count how many micronutrients have reported data
  const reportedCount = MICRONUTRIENT_KEYS.filter((k) => micronutrients[k] !== null).length;

  return (
    <article className="panel p-0 overflow-hidden border-[#252b38] bg-[#10131a] transition-all">
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 md:px-6 bg-[#131722] hover:bg-[#181d2b] transition border-0 text-left cursor-pointer"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#27321b] text-lime flex items-center justify-center font-bold text-sm flex-shrink-0">
            ✦
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-sm text-white m-0">
                Detailed Nutrition & Micronutrient Breakdown
              </h3>
              <span className="tag green text-[10px] py-0.5 px-2">
                {reportedCount} of 18 tracked
              </span>
            </div>
            <p className="text-[11px] text-[#838b9c] m-0 mt-0.5">
              Vitamins, minerals, fiber & sub-macros against standard reference guidelines.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8c94a5]">
          <span className="hidden sm:inline font-medium">
            {expanded ? 'Collapse' : 'Expand breakdown'}
          </span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {/* Accordion Content */}
      {expanded && (
        <div className="p-4 md:p-6 space-y-5 border-t border-[#1f2430] animate-fade-in">
          {/* Medical Disclaimer Banner */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#151922] border border-[#272e3d] text-[#939baa] text-xs leading-relaxed">
            <Info size={16} className="text-lime flex-shrink-0 mt-0.5" />
            <div>
              <b className="text-[#dfe3eb] block mb-0.5">General Dietary Reference Guidelines</b>
              Daily reference values (RDAs) shown are general benchmarks for healthy adults based on FDA and ICMR recommendations. They are provided for informational tracking and are not personalized medical advice or clinical deficiency diagnoses. Unreported values indicate missing dataset entries, not zero intake.
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'all', label: 'All Nutrients' },
              { id: 'minerals', label: 'Minerals' },
              { id: 'vitamins', label: 'Vitamins' },
              { id: 'macros', label: 'Fiber & Fats' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition text-xs border ${
                  activeCategory === tab.id
                    ? 'bg-lime text-black border-lime font-bold'
                    : 'bg-[#151922] text-[#8b93a3] border-[#252c3c] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Grid of Nutrients */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredNutrients.map((item) => {
              const isKnown = item.consumed !== null && item.consumed !== undefined;
              const consumedNum = isKnown ? Number(item.consumed) : 0;
              const targetNum = Number(item.target) || 1;
              const pct = isKnown && targetNum > 0 ? Math.round((consumedNum / targetNum) * 100) : 0;
              const isOverLimit = item.isLimit && isKnown && consumedNum > targetNum;

              return (
                <div
                  key={item.key}
                  className={`p-3.5 rounded-xl border transition flex flex-col justify-between ${
                    isKnown ? 'bg-[#121620] border-[#222837]' : 'bg-[#0f1218] border-[#1b202c] opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-semibold text-xs text-white truncate">{item.name}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                          !isKnown
                            ? 'bg-[#1c212c] text-[#788091]'
                            : isOverLimit
                            ? 'bg-red-950/60 text-red-300'
                            : pct >= 100
                            ? 'bg-emerald-950/60 text-emerald-300'
                            : 'bg-[#1c2230] text-[#a4adbe]'
                        }`}
                      >
                        {isKnown ? `${pct}%` : 'Not reported'}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1 my-2">
                      {isKnown ? (
                        <>
                          <strong className="text-base font-display font-bold text-white">
                            {item.consumed}
                          </strong>
                          <span className="text-xs text-[#8c94a5]">
                            / {item.target > 0 ? `${item.target} ` : ''}{item.unit}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-[#6e7687] italic">
                          No reported data in logged foods
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="bar h-1.5 bg-[#1b202c]">
                      <i
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          backgroundColor: isOverLimit
                            ? '#f87171'
                            : pct >= 100
                            ? 'var(--lime)'
                            : '#8171ce',
                        }}
                      ></i>
                    </div>

                    {item.coverageInfo && totalEntries > 0 && (
                      <span className="text-[10px] text-[#71798a] block mt-1.5">
                        Reported in {item.coverageInfo.reportedCount} of {totalEntries} food(s)
                      </span>
                    )}
                    {item.desc && (
                      <span className="text-[10px] text-[#71798a] block mt-1.5 truncate" title={item.desc}>
                        {item.desc}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}

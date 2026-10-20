import React from 'react';
import { DAILY_REFERENCE_VALUES } from '../../utils/nutritionCalculations';

export default function SubMacroTracker({ totals }) {
  const metrics = [
    {
      name: 'Dietary Fiber',
      consumed: totals?.fiber,
      target: DAILY_REFERENCE_VALUES.fiber,
      unit: 'g',
      type: 'target',
      color: 'var(--lime)',
      desc: 'Goal: 28g minimum',
    },
    {
      name: 'Total Sugars',
      consumed: totals?.sugar,
      target: DAILY_REFERENCE_VALUES.sugar,
      unit: 'g',
      type: 'limit',
      color: '#ffb86c',
      desc: 'Limit: < 50g added/free',
    },
    {
      name: 'Saturated Fat',
      consumed: totals?.saturated_fat,
      target: DAILY_REFERENCE_VALUES.saturated_fat,
      unit: 'g',
      type: 'limit',
      color: '#f87171',
      desc: 'Limit: < 20g (<10% kcal)',
    },
    {
      name: 'Sodium',
      consumed: totals?.sodium,
      target: DAILY_REFERENCE_VALUES.sodium.target,
      unit: 'mg',
      type: 'limit',
      color: '#6cb9ff',
      desc: 'Limit: < 2,300mg',
    },
  ];

  return (
    <article className="panel flex flex-col justify-between">
      <div className="flex items-start justify-between mb-4">
        <div>
          <small className="eyebrow block">HEALTH BENCHMARKS</small>
          <h3 className="font-display font-bold text-base text-white m-0 mt-1">
            Fiber, sugar & sodium
          </h3>
        </div>
        <span className="tag">Guidelines</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((m) => {
          const isKnown = m.consumed !== null && m.consumed !== undefined;
          const consumedNum = isKnown ? Number(m.consumed) : 0;
          const pct = isKnown && m.target > 0 ? Math.round((consumedNum / m.target) * 100) : 0;
          const isOverLimit = m.type === 'limit' && isKnown && consumedNum > m.target;

          return (
            <div
              key={m.name}
              className={`p-3.5 rounded-xl border flex flex-col justify-between transition ${
                isKnown ? 'bg-[#121620] border-[#222838]' : 'bg-[#0f1218] border-[#1b202c] opacity-75'
              }`}
            >
              <div>
                <div className="flex justify-between items-center mb-1">
                  <b className="text-xs text-white truncate">{m.name}</b>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                      !isKnown
                        ? 'bg-[#1b202c] text-[#71788a]'
                        : isOverLimit
                        ? 'bg-rose-950/70 text-rose-300'
                        : 'bg-[#1a2130] text-[#a4adbe]'
                    }`}
                  >
                    {isKnown ? `${pct}%` : 'Unreported'}
                  </span>
                </div>

                <div className="my-2">
                  {isKnown ? (
                    <strong className="block font-display font-extrabold text-lg text-white">
                      {m.consumed}{' '}
                      <small className="text-[10px] text-[#81899a] font-normal">
                        / {m.target} {m.unit}
                      </small>
                    </strong>
                  ) : (
                    <span className="text-[11px] text-[#6d7586] italic block">
                      Not reported in foods
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="bar h-1.5 bg-[#1d2332]">
                  <i
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      backgroundColor: isOverLimit ? '#f87171' : m.color,
                    }}
                  />
                </div>
                <span className="text-[10px] text-[#71798a] block mt-1.5">
                  {m.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

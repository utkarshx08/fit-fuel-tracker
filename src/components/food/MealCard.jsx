import React from 'react';
import { Plus, Trash2, Pencil, Copy, Tag } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

export default function MealCard({
  mealName,
  entries = [],
  onAddFood,
  onEditFood,
  onDuplicateFood,
  onRemoveFood,
}) {
  const totalCalories = entries.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
  const totalProtein = entries.reduce((sum, item) => sum + (Number(item.protein) || 0), 0);
  const totalCarbs = entries.reduce((sum, item) => sum + (Number(item.carbs) || 0), 0);
  const totalFats = entries.reduce((sum, item) => sum + (Number(item.fats) || 0), 0);

  return (
    <article className="panel p-0 overflow-hidden mb-4 border-[#242936] bg-[#10131a]">
      {/* Meal Header */}
      <div className="flex items-center justify-between p-4 md:px-5 border-b border-[#242936] bg-[#131722]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display font-bold text-sm text-white m-0">{mealName}</h3>
            <span className="text-[11px] text-[#788193]">
              ({entries.length} {entries.length === 1 ? 'item' : 'items'})
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#858d9d] mt-1">
            <span className="font-bold text-[#e1e5ee]">{formatNumber(totalCalories)} kcal</span>
            <span>•</span>
            <span className="text-purpleAccent">{Math.round(totalProtein)}g P</span>
            <span>•</span>
            <span className="text-orangeAccent">{Math.round(totalCarbs)}g C</span>
            <span>•</span>
            <span className="text-blueAccent">{Math.round(totalFats)}g F</span>
          </div>
        </div>

        <button
          onClick={() => onAddFood(mealName)}
          className="border border-[#343a46] rounded-lg bg-[#161a25] text-lime px-3 py-1.5 text-xs font-semibold hover:border-lime hover:bg-[#1a2130] transition flex items-center gap-1.5 cursor-pointer"
        >
          <Plus size={13} /> Add food
        </button>
      </div>

      {/* Entries */}
      {entries.length > 0 ? (
        <div className="divide-y divide-[#1e232f]">
          {entries.map((item) => (
            <div
              key={item.id}
              className="flex items-center px-4 md:px-5 py-3.5 gap-3 hover:bg-[#141822] transition"
            >
              <span className="w-2 h-2 rounded-[3px] bg-lime flex-shrink-0 mt-0.5"></span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <b className="text-xs text-white block truncate">{item.name}</b>
                  {item.brand && (
                    <span className="text-[10px] text-[#7e8798] px-1.5 py-0.2 rounded bg-[#181d28] border border-[#262c3a] truncate max-w-[120px]">
                      {item.brand}
                    </span>
                  )}
                  {item.source && (
                    <span className="hidden sm:inline-block text-[9px] text-[#6d7586] truncate">
                      [{item.source}]
                    </span>
                  )}
                </div>

                <div className="text-[10px] text-[#858d9d] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[#a4adbe] font-medium">
                    {item.serving_size} {item.serving_unit}
                  </span>
                  <span>•</span>
                  <span>
                    <b className="text-purpleAccent font-medium">{Math.round(Number(item.protein) || 0)}g</b> P
                  </span>
                  <span>•</span>
                  <span>
                    <b className="text-orangeAccent font-medium">{Math.round(Number(item.carbs) || 0)}g</b> C
                  </span>
                  <span>•</span>
                  <span>
                    <b className="text-blueAccent font-medium">{Math.round(Number(item.fats) || 0)}g</b> F
                  </span>
                  {item.fiber !== null && item.fiber !== undefined && (
                    <>
                      <span>•</span>
                      <span>{Math.round(Number(item.fiber) || 0)}g fiber</span>
                    </>
                  )}
                </div>
              </div>

              <div className="text-right whitespace-nowrap">
                <span className="text-xs text-[#dfe3eb] font-bold block">
                  {formatNumber(item.calories)} kcal
                </span>
              </div>

              {/* Action buttons: Edit, Duplicate, Remove */}
              <div className="flex items-center gap-1 ml-1 flex-shrink-0">
                {onEditFood && (
                  <button
                    onClick={() => onEditFood(item)}
                    title="Edit entry (adjust serving & nutrients)"
                    className="text-[#70798a] hover:text-white p-1.5 rounded-md hover:bg-[#1f2533] transition flex items-center justify-center border-0 bg-transparent cursor-pointer"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil size={13} />
                  </button>
                )}

                {onDuplicateFood && (
                  <button
                    onClick={() => onDuplicateFood(item.id, mealName)}
                    title="Duplicate entry"
                    className="text-[#70798a] hover:text-lime p-1.5 rounded-md hover:bg-[#1f2533] transition flex items-center justify-center border-0 bg-transparent cursor-pointer"
                    aria-label={`Duplicate ${item.name}`}
                  >
                    <Copy size={13} />
                  </button>
                )}

                {onRemoveFood && (
                  <button
                    onClick={() => onRemoveFood(item.id)}
                    title="Remove entry"
                    className="text-[#70798a] hover:text-red-400 p-1.5 rounded-md hover:bg-[#1f2533] transition flex items-center justify-center border-0 bg-transparent cursor-pointer"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-5 text-center text-[#727a8a] text-xs">
          <span>No foods logged for {mealName.toLowerCase()} yet.</span>
        </div>
      )}
    </article>
  );
}

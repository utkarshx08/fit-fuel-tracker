/**
 * FitFuel 2.0 Comprehensive Nutrition & Micronutrient Calculation Engine
 * Inspired by MyFitnessPal and USDA / FDA Dietary Guidelines.
 * 
 * Features:
 * - Robust unit conversions: g, kg, mg, ml, l, cups, pieces, slices, rotis, scoops, servings.
 * - Dynamic density and explicit food serving options resolution.
 * - Preserves distinction between known 0 values vs unknown/unreported values (null).
 * - Full support for macronutrients and 18 core micronutrients.
 * - General reference Daily Values (FDA / ICMR RDAs).
 * - Accurate negative remaining calorie computation with over-goal flags.
 */

// General Reference Daily Values for healthy adults (FDA / ICMR Dietary Reference Intakes)
// Labeled as general reference benchmarks, NOT personalized medical advice.
export const DAILY_REFERENCE_VALUES = {
  // Macros & Related
  calories: 2000,
  protein: 50, // FDA minimum reference (users customize this)
  carbs: 275,
  fats: 78,
  fiber: 28, // g
  sugar: 50, // g (added sugars guideline)
  saturated_fat: 20, // g (<10% of calories)
  trans_fat: 0, // g (keep as low as possible)

  // Minerals
  sodium: { name: 'Sodium', target: 2300, unit: 'mg', category: 'minerals' },
  potassium: { name: 'Potassium', target: 3400, unit: 'mg', category: 'minerals' },
  calcium: { name: 'Calcium', target: 1000, unit: 'mg', category: 'minerals' },
  iron: { name: 'Iron', target: 18, unit: 'mg', category: 'minerals' },
  magnesium: { name: 'Magnesium', target: 420, unit: 'mg', category: 'minerals' },
  phosphorus: { name: 'Phosphorus', target: 1250, unit: 'mg', category: 'minerals' },
  zinc: { name: 'Zinc', target: 11, unit: 'mg', category: 'minerals' },

  // Vitamins
  vitamin_a: { name: 'Vitamin A', target: 900, unit: 'µg', category: 'vitamins' },
  vitamin_c: { name: 'Vitamin C', target: 90, unit: 'mg', category: 'vitamins' },
  vitamin_d: { name: 'Vitamin D', target: 20, unit: 'µg', category: 'vitamins' },
  vitamin_e: { name: 'Vitamin E', target: 15, unit: 'mg', category: 'vitamins' },
  vitamin_k: { name: 'Vitamin K', target: 120, unit: 'µg', category: 'vitamins' },
  thiamin: { name: 'Thiamin (B1)', target: 1.2, unit: 'mg', category: 'vitamins' },
  riboflavin: { name: 'Riboflavin (B2)', target: 1.3, unit: 'mg', category: 'vitamins' },
  niacin: { name: 'Niacin (B3)', target: 16, unit: 'mg', category: 'vitamins' },
  vitamin_b6: { name: 'Vitamin B6', target: 1.7, unit: 'mg', category: 'vitamins' },
  folate: { name: 'Folate (B9)', target: 400, unit: 'µg', category: 'vitamins' },
  vitamin_b12: { name: 'Vitamin B12', target: 2.4, unit: 'µg', category: 'vitamins' },
  choline: { name: 'Choline', target: 550, unit: 'mg', category: 'vitamins' },
};

export const MICRONUTRIENT_KEYS = [
  'sodium',
  'potassium',
  'calcium',
  'iron',
  'magnesium',
  'phosphorus',
  'zinc',
  'vitamin_a',
  'vitamin_c',
  'vitamin_d',
  'vitamin_e',
  'vitamin_k',
  'thiamin',
  'riboflavin',
  'niacin',
  'vitamin_b6',
  'folate',
  'vitamin_b12',
  'choline',
];

/**
 * Normalizes unit strings (e.g. 'Grams', 'g', 'cup', 'cups', 'piece', 'pcs')
 */
export function normalizeUnit(unit = '') {
  const u = String(unit || '').trim().toLowerCase();
  if (['g', 'gram', 'grams'].includes(u)) return 'g';
  if (['kg', 'kilogram', 'kilograms'].includes(u)) return 'kg';
  if (['mg', 'milligram', 'milligrams'].includes(u)) return 'mg';
  if (['oz', 'ounce', 'ounces'].includes(u)) return 'oz';
  if (['ml', 'milliliter', 'milliliters'].includes(u)) return 'ml';
  if (['l', 'liter', 'litres', 'liters'].includes(u)) return 'l';
  if (['cup', 'cups'].includes(u)) return 'cup';
  if (['tbsp', 'tablespoon', 'tablespoons'].includes(u)) return 'tbsp';
  if (['tsp', 'teaspoon', 'teaspoons'].includes(u)) return 'tsp';
  if (['piece', 'pieces', 'pc', 'pcs', 'item', 'items'].includes(u)) return 'piece';
  if (['slice', 'slices'].includes(u)) return 'slice';
  if (['roti', 'rotis', 'chapati', 'chapatis'].includes(u)) return 'roti';
  if (['scoop', 'scoops'].includes(u)) return 'scoop';
  if (['bowl', 'bowls', 'katori', 'katoris'].includes(u)) return 'bowl';
  if (['serving', 'servings'].includes(u)) return 'serving';
  return u || 'serving';
}

/**
 * Converts a given quantity and unit to the base unit/grams of a food item.
 * @param {Object} food - The base food item
 * @param {number} quantity - Quantity of the unit
 * @param {string} unit - Measurement unit
 * @returns {number} The multiplier relative to the food's base reference values
 */
export function calculateServingMultiplier(food, quantity, unit) {
  const qty = Number(quantity);
  if (isNaN(qty) || qty <= 0) return 0;

  const baseServingSize = Number(food.serving_size || food.servingSize) || 100;
  const baseServingUnit = normalizeUnit(food.serving_unit || food.servingUnit || 'g');
  const targetUnit = normalizeUnit(unit || baseServingUnit);

  // 1. Direct unit match
  if (targetUnit === baseServingUnit) {
    return qty / (baseServingSize || 1);
  }

  // 2. Check predefined serving options for explicit gram weight
  if (Array.isArray(food.serving_options) && food.serving_options.length > 0) {
    const matchedOption = food.serving_options.find((opt) => normalizeUnit(opt.unit) === targetUnit);
    if (matchedOption && matchedOption.weight_g) {
      const totalWeightG = (qty / (matchedOption.amount || 1)) * matchedOption.weight_g;
      // Convert to food's base unit (if food base is in g)
      if (baseServingUnit === 'g') {
        return totalWeightG / baseServingSize;
      }
    }
  }

  // 3. Weight-to-weight conversions (g, kg, mg, oz)
  const weightInGrams = {
    g: 1,
    kg: 1000,
    mg: 0.001,
    oz: 28.3495,
  };

  if (weightInGrams[targetUnit] && weightInGrams[baseServingUnit]) {
    const targetGrams = qty * weightInGrams[targetUnit];
    const baseGrams = baseServingSize * weightInGrams[baseServingUnit];
    return targetGrams / baseGrams;
  }

  // 4. Volume-to-volume conversions (ml, l, cup, tbsp, tsp)
  const volumeInMl = {
    ml: 1,
    l: 1000,
    cup: 240,
    tbsp: 15,
    tsp: 5,
  };

  if (volumeInMl[targetUnit] && volumeInMl[baseServingUnit]) {
    const targetMl = qty * volumeInMl[targetUnit];
    const baseMl = baseServingSize * volumeInMl[baseServingUnit];
    return targetMl / baseMl;
  }

  // 5. Volume to Weight with food density estimation
  // Milk & liquid dairy ~ 1.03 g/ml; honey/syrup ~ 1.4 g/ml; oil ~ 0.92 g/ml; water ~ 1.0 g/ml
  if (volumeInMl[targetUnit] && weightInGrams[baseServingUnit]) {
    let density = 1.0;
    const nameLower = (food.name || '').toLowerCase();
    if (nameLower.includes('milk') || nameLower.includes('curd') || nameLower.includes('dahi')) density = 1.03;
    else if (nameLower.includes('oil') || nameLower.includes('ghee')) density = 0.92;
    else if (nameLower.includes('flour') || nameLower.includes('oats')) density = 0.55;

    const targetGrams = qty * volumeInMl[targetUnit] * density;
    const baseGrams = baseServingSize * weightInGrams[baseServingUnit];
    return targetGrams / baseGrams;
  }

  // 6. Discrete piece / slice / scoop / serving handling
  if (['piece', 'slice', 'roti', 'scoop', 'serving', 'bowl'].includes(targetUnit)) {
    // If food has a piece weight recorded, use it
    if (food.serving_weight_g && baseServingUnit === 'g') {
      const totalGrams = qty * food.serving_weight_g;
      return totalGrams / baseServingSize;
    }
    // Otherwise scale linearly by count
    return qty;
  }

  // Default fallback: direct quantity ratio
  return qty / (baseServingSize || 1);
}

/**
 * Safely scales an individual nutrient value.
 * Preserves null/undefined for unknown nutrients (never converts unknown to 0).
 */
export function scaleNutrient(value, multiplier, decimalPlaces = 1) {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return null;
  }
  const scaled = Number(value) * multiplier;
  if (decimalPlaces === 0) {
    return Math.max(0, Math.round(scaled));
  }
  const factor = Math.pow(10, decimalPlaces);
  return Math.max(0, Math.round(scaled * factor) / factor);
}

/**
 * Calculates complete scaled nutritional profile (calories, macros, and all micronutrients).
 * @param {Object} food - The base food item
 * @param {number} quantity - Quantity of the selected unit
 * @param {string} unit - Measurement unit
 * @returns {Object} Complete scaled nutrition object with micronutrients
 */
export function calculateServingNutrition(food, quantity, unit = null) {
  if (!food) {
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: null,
      sugar: null,
      saturated_fat: null,
      trans_fat: null,
      sodium: null,
      potassium: null,
      micronutrients: {},
    };
  }

  const qty = Number(quantity);
  if (isNaN(qty) || qty <= 0) {
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: null,
      sugar: null,
      saturated_fat: null,
      trans_fat: null,
      sodium: null,
      potassium: null,
      micronutrients: {},
    };
  }

  const multiplier = calculateServingMultiplier(food, qty, unit);

  // Scaled Macros
  const calories = scaleNutrient(food.calories, multiplier, 0) ?? 0;
  const protein = scaleNutrient(food.protein, multiplier, 1) ?? 0;
  const carbs = scaleNutrient(food.carbs, multiplier, 1) ?? 0;
  const fats = scaleNutrient(food.fats, multiplier, 1) ?? 0;
  const fiber = scaleNutrient(food.fiber, multiplier, 1);
  const sugar = scaleNutrient(food.sugar, multiplier, 1);
  const saturated_fat = scaleNutrient(food.saturated_fat, multiplier, 1);
  const trans_fat = scaleNutrient(food.trans_fat, multiplier, 1);

  // Scaled Micronutrients
  const micros = {};
  MICRONUTRIENT_KEYS.forEach((key) => {
    // Check if food has key directly or in food.micronutrients
    const rawVal = food[key] !== undefined ? food[key] : food.micronutrients?.[key];
    const ref = DAILY_REFERENCE_VALUES[key];
    const decimals = ref && ref.unit === 'mg' && ref.target < 10 ? 2 : ref && ref.unit === 'µg' ? 1 : 1;
    micros[key] = scaleNutrient(rawVal, multiplier, decimals);
  });

  return {
    calories,
    protein,
    carbs,
    fats,
    fiber,
    sugar,
    saturated_fat,
    trans_fat,
    sodium: micros.sodium,
    potassium: micros.potassium,
    micronutrients: micros,
  };
}

/**
 * Calculates macro calorie distribution.
 * Protein: 4 kcal/g, Carbs: 4 kcal/g, Fats: 9 kcal/g.
 */
export function calculateMacroCalories(protein = 0, carbs = 0, fats = 0) {
  const pCal = (Number(protein) || 0) * 4;
  const cCal = (Number(carbs) || 0) * 4;
  const fCal = (Number(fats) || 0) * 9;
  return {
    proteinCalories: Math.round(pCal),
    carbsCalories: Math.round(cCal),
    fatsCalories: Math.round(fCal),
    totalMacroCalories: Math.round(pCal + cCal + fCal),
  };
}

/**
 * Calculates the percentage of total calories from each macro.
 */
export function calculateMacroPercentages(protein = 0, carbs = 0, fats = 0) {
  const { proteinCalories, carbsCalories, fatsCalories, totalMacroCalories } = calculateMacroCalories(
    protein,
    carbs,
    fats
  );
  if (totalMacroCalories <= 0) {
    return { proteinPct: 0, carbsPct: 0, fatsPct: 0 };
  }
  return {
    proteinPct: Math.round((proteinCalories / totalMacroCalories) * 100),
    carbsPct: Math.round((carbsCalories / totalMacroCalories) * 100),
    fatsPct: Math.round((fatsCalories / totalMacroCalories) * 100),
  };
}

/**
 * Calculates remaining calories given goal, consumed, and optionally burned.
 * In FitFuel 2.0, remaining calories = goal - consumed.
 * Allows negative numbers if user is over their goal!
 * @param {number} goal - Daily calorie goal
 * @param {number} consumed - Calories consumed so far
 * @param {number} burned - Optional calories burned through exercise
 * @param {boolean} includeBurned - Whether to credit burned calories back
 * @returns {number} Net remaining calories (can be negative if over goal)
 */
export function calculateRemainingCalories(goal = 2800, consumed = 0, burned = 0, allowNegative = true) {
  const g = Number(goal) || 0;
  const c = Number(consumed) || 0;
  const b = Number(burned) || 0;
  const remaining = Math.round(g - c + b);
  return allowNegative ? remaining : Math.max(0, remaining);
}

/**
 * Calculates progress percentage toward a goal.
 */
export function calculateProgressPercentage(current = 0, target = 1, allowOver = false) {
  const cur = Number(current) || 0;
  const tgt = Number(target) || 0;
  if (tgt <= 0) return 0;
  const pct = Math.round((cur / tgt) * 100);
  return allowOver ? pct : Math.min(100, Math.max(0, pct));
}

/**
 * Sums up nutritional values across diary entries, preserving unknown values
 * and computing coverage statistics.
 * @param {Array} entries - List of diary entries
 * @returns {Object} Comprehensive totals including macros, micros, and per-meal breakdowns
 */
export function calculateDiaryTotals(entries = []) {
  const defaultTotals = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fiber: 0,
    sugar: null,
    saturated_fat: null,
    trans_fat: null,
    sodium: null,
    potassium: null,
    micronutrients: {},
    coverage: {},
    byMeal: {
      Breakfast: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
      Lunch: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
      Dinner: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
      Snacks: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    },
    entryCount: 0,
  };

  if (!Array.isArray(entries) || entries.length === 0) {
    return defaultTotals;
  }

  let totalCalories = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFats = 0;

  // Track sub-macros and micronutrients with explicit counts of reported entries
  const sums = {};
  const counts = {};

  const trackedKeys = [
    'fiber',
    'sugar',
    'saturated_fat',
    'trans_fat',
    ...MICRONUTRIENT_KEYS,
  ];

  trackedKeys.forEach((key) => {
    sums[key] = 0;
    counts[key] = 0;
  });

  const byMeal = {
    Breakfast: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Lunch: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Dinner: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
    Snacks: { calories: 0, protein: 0, carbs: 0, fats: 0, count: 0 },
  };

  entries.forEach((entry) => {
    const cal = Math.round(Number(entry.calories) || 0);
    const p = Math.round(Number(entry.protein) || 0);
    const c = Math.round(Number(entry.carbs) || 0);
    const f = Math.round(Number(entry.fats) || 0);

    totalCalories += cal;
    totalProtein += p;
    totalCarbs += c;
    totalFats += f;

    const mealKey = entry.meal && byMeal[entry.meal] ? entry.meal : 'Snacks';
    byMeal[mealKey].calories += cal;
    byMeal[mealKey].protein += p;
    byMeal[mealKey].carbs += c;
    byMeal[mealKey].fats += f;
    byMeal[mealKey].count += 1;

    // Track sub-macros
    ['fiber', 'sugar', 'saturated_fat', 'trans_fat'].forEach((subKey) => {
      const val = entry[subKey];
      if (val !== null && val !== undefined && !isNaN(Number(val))) {
        sums[subKey] += Number(val);
        counts[subKey] += 1;
      }
    });

    // Track micronutrients from entry.micronutrients or entry root
    MICRONUTRIENT_KEYS.forEach((mKey) => {
      const val =
        entry[mKey] !== undefined && entry[mKey] !== null
          ? entry[mKey]
          : entry.micronutrients?.[mKey];
      if (val !== null && val !== undefined && !isNaN(Number(val))) {
        sums[mKey] += Number(val);
        counts[mKey] += 1;
      }
    });
  });

  // Build final micronutrients object
  const micronutrients = {};
  const coverage = {};

  MICRONUTRIENT_KEYS.forEach((mKey) => {
    if (counts[mKey] > 0) {
      micronutrients[mKey] = Math.round(sums[mKey] * 10) / 10;
    } else {
      micronutrients[mKey] = null; // Unreported across all logged items
    }
    coverage[mKey] = {
      reportedCount: counts[mKey],
      totalEntries: entries.length,
      percentage: Math.round((counts[mKey] / entries.length) * 100),
    };
  });

  // Round meal totals
  Object.keys(byMeal).forEach((mk) => {
    byMeal[mk].protein = Math.round(byMeal[mk].protein * 10) / 10;
    byMeal[mk].carbs = Math.round(byMeal[mk].carbs * 10) / 10;
    byMeal[mk].fats = Math.round(byMeal[mk].fats * 10) / 10;
  });

  return {
    calories: Math.round(totalCalories),
    protein: Math.round(totalProtein * 10) / 10,
    carbs: Math.round(totalCarbs * 10) / 10,
    fats: Math.round(totalFats * 10) / 10,
    fiber: counts.fiber > 0 ? Math.round(sums.fiber * 10) / 10 : null,
    sugar: counts.sugar > 0 ? Math.round(sums.sugar * 10) / 10 : null,
    saturated_fat: counts.saturated_fat > 0 ? Math.round(sums.saturated_fat * 10) / 10 : null,
    trans_fat: counts.trans_fat > 0 ? Math.round(sums.trans_fat * 10) / 10 : null,
    sodium: counts.sodium > 0 ? Math.round(sums.sodium) : null,
    potassium: counts.potassium > 0 ? Math.round(sums.potassium) : null,
    micronutrients,
    coverage,
    byMeal,
    entryCount: entries.length,
  };
}

/**
 * Sanitizes input string to prevent XSS.
 */
export function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c] || c));
}

/**
 * FitFuel 2.0 Nutrition API Integration Service
 * Multi-tiered food search:
 * 1. User's Personal Custom Foods (Immediate)
 * 2. Curated Static Food Database (Immediate, Verified Indian & Global Staples)
 * 3. USDA FoodData Central API (Live, High-precision Micronutrients)
 * 4. Open Food Facts API (Live, Barcode & Global Packaged Goods)
 * 
 * Features:
 * - Local in-memory LRU cache to prevent repeated API calls
 * - Instant local results while remote APIs resolve asynchronously
 * - Intelligent deduplication by source ID, barcode, and normalized name
 * - Preserves verified, branded, and crowdsourced source indicators
 * - Safe handling of rate limits, timeouts, and offline mode
 */

import { CURATED_FOOD_DATABASE } from '../data/curatedFoods';

export const getUsdaKey = () => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_USDA_API_KEY) {
    return import.meta.env.VITE_USDA_API_KEY.trim().replace(/^["']|["']$/g, '');
  }
  return 'DEMO_KEY';
};

const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';
const OFF_DIRECT_URL = 'https://world.openfoodfacts.org/cgi/search.pl';

// In-memory + localStorage cache for external search queries (TTL: 24 hours)
const searchCache = new Map();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const STORAGE_CACHE_KEY = 'fitfuel_nutrition_search_cache_v1';
const MAX_STORAGE_ENTRIES = 50;

function readStorageCache() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(STORAGE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getCachedSearch(cacheKey) {
  const mem = searchCache.get(cacheKey);
  if (mem && Date.now() - mem.timestamp < CACHE_TTL_MS) {
    return mem.data;
  }
  const stored = readStorageCache()[cacheKey];
  if (stored && Date.now() - stored.timestamp < CACHE_TTL_MS) {
    searchCache.set(cacheKey, stored);
    return stored.data;
  }
  return null;
}

function setCachedSearch(cacheKey, data) {
  const entry = { data, timestamp: Date.now() };
  searchCache.set(cacheKey, entry);
  try {
    if (typeof localStorage === 'undefined') return;
    const all = readStorageCache();
    all[cacheKey] = entry;
    const keys = Object.keys(all);
    if (keys.length > MAX_STORAGE_ENTRIES) {
      keys
        .sort((a, b) => (all[a]?.timestamp || 0) - (all[b]?.timestamp || 0))
        .slice(0, keys.length - MAX_STORAGE_ENTRIES)
        .forEach((k) => delete all[k]);
    }
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export const VERIFIED_STAPLE_FOODS = CURATED_FOOD_DATABASE;

/**
 * Searches curated local database (instant, offline resilient)
 */
export function searchLocalFoods(query, customFoods = []) {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) return [];

  // Match custom foods
  const matchedCustom = (customFoods || [])
    .filter(
      (f) =>
        f.name.toLowerCase().includes(trimmed) ||
        (f.brand && f.brand.toLowerCase().includes(trimmed))
    )
    .map((f) => ({
      ...f,
      source: f.source || 'Custom Food',
      is_custom: true,
      data_quality: 'custom',
    }));

  // Match curated staple foods
  const matchedCurated = CURATED_FOOD_DATABASE.filter(
    (f) =>
      f.name.toLowerCase().includes(trimmed) ||
      (f.brand && f.brand.toLowerCase().includes(trimmed)) ||
      (f.category && f.category.toLowerCase().includes(trimmed))
  ).map((f) => ({
    ...f,
    source: f.source || 'Verified Database',
    is_verified: true,
    data_quality: 'verified',
  }));

  return [...matchedCustom, ...matchedCurated];
}

/**
 * Searches USDA FoodData Central API with complete nutrient extraction
 */
export async function searchUSDA(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const apiKey = getUsdaKey();
  const cacheKey = `usda_${trimmed.toLowerCase()}`;
  const cached = getCachedSearch(cacheKey);
  if (cached) {
    return cached;
  }

  const url = `${USDA_BASE_URL}/foods/search?api_key=${encodeURIComponent(apiKey)}`;
  const payload = {
    query: trimmed,
    pageSize: 15,
    dataType: ['Foundation', 'SR Legacy', 'Branded', 'Survey (FNDDS)'],
  };

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(9000),
    });
  } catch (netErr) {
    // If POST fails with network issue, attempt simple GET
    const getUrl = `${USDA_BASE_URL}/foods/search?query=${encodeURIComponent(trimmed)}&pageSize=15&api_key=${encodeURIComponent(apiKey)}`;
    response = await fetch(getUrl, { signal: AbortSignal.timeout(9000) });
  }

  if (!response.ok) {
    let errorDetail = '';
    try {
      const errJson = await response.json();
      errorDetail = errJson.message || errJson.error?.message || '';
    } catch (e) {
      // Non-JSON response
    }
    throw new Error(`USDA API error: HTTP ${response.status}${errorDetail ? ` - ${errorDetail}` : ''}`);
  }

  const data = await response.json();
  if (!data.foods || !Array.isArray(data.foods)) {
    return [];
  }

  const results = data.foods.map((item) => {
    const nutrients = item.foodNutrients || [];

    const getNutrient = (names, ids = []) => {
      // 1. Exact ID match
      for (const id of ids) {
        const found = nutrients.find((n) => n.nutrientId === id);
        if (found && !isNaN(Number(found.value))) {
          return Number(found.value);
        }
      }
      // 2. Exact or partial name match
      for (const name of names) {
        const found = nutrients.find(
          (n) => n.nutrientName && n.nutrientName.toLowerCase().includes(name.toLowerCase())
        );
        if (found && !isNaN(Number(found.value))) {
          return Number(found.value);
        }
      }
      return null;
    };

    // Calories: check KCAL first, then convert from KJ
    let calories = 0;
    const kcalNutrient = nutrients.find(
      (n) =>
        n.nutrientId === 1008 ||
        (n.unitName && n.unitName.toUpperCase() === 'KCAL') ||
        (n.nutrientName && n.nutrientName.toLowerCase() === 'energy' && n.unitName?.toUpperCase() === 'KCAL')
    );
    if (kcalNutrient && !isNaN(Number(kcalNutrient.value))) {
      calories = Number(kcalNutrient.value);
    } else {
      const kjNutrient = nutrients.find(
        (n) => n.nutrientId === 1062 || (n.unitName && n.unitName.toUpperCase() === 'KJ')
      );
      if (kjNutrient && !isNaN(Number(kjNutrient.value))) {
        calories = Number(kjNutrient.value) / 4.184;
      }
    }

    const protein = getNutrient(['Protein'], [1003]) ?? 0;
    const carbs = getNutrient(['Carbohydrate, by difference', 'Carbohydrate'], [1005]) ?? 0;
    const fats = getNutrient(['Total lipid (fat)', 'Fat'], [1004]) ?? 0;
    const fiber = getNutrient(['Fiber, total dietary', 'Fiber'], [1079]);
    const sugar = getNutrient(['Sugars, total including NLEA', 'Total Sugars'], [2000, 1063]);
    const saturated_fat = getNutrient(['Fatty acids, total saturated'], [1258]);
    const trans_fat = getNutrient(['Fatty acids, total trans'], [1257]);

    // Micronutrients
    const sodium = getNutrient(['Sodium, Na'], [1093]);
    const potassium = getNutrient(['Potassium, K'], [1092]);
    const calcium = getNutrient(['Calcium, Ca'], [1087]);
    const iron = getNutrient(['Iron, Fe'], [1089]);
    const magnesium = getNutrient(['Magnesium, Mg'], [1090]);
    const phosphorus = getNutrient(['Phosphorus, P'], [1091]);
    const zinc = getNutrient(['Zinc, Zn'], [1095]);
    const vitamin_a = getNutrient(['Vitamin A, RAE'], [1106, 1104]);
    const vitamin_c = getNutrient(['Vitamin C, total ascorbic acid'], [1162]);
    const vitamin_d = getNutrient(['Vitamin D (D2 + D3)'], [1114, 1110]);
    const vitamin_e = getNutrient(['Vitamin E (alpha-tocopherol)'], [1109]);
    const vitamin_k = getNutrient(['Vitamin K (phylloquinone)'], [1185]);
    const thiamin = getNutrient(['Thiamin'], [1165]);
    const riboflavin = getNutrient(['Riboflavin'], [1166]);
    const niacin = getNutrient(['Niacin'], [1167]);
    const vitamin_b6 = getNutrient(['Vitamin B-6'], [1175]);
    const folate = getNutrient(['Folate, total'], [1177, 1176]);
    const vitamin_b12 = getNutrient(['Vitamin B-12'], [1178]);
    const choline = getNutrient(['Choline, total'], [1180]);

    const servingSize = Number(item.servingSize) || 100;
    const servingUnit = item.servingSizeUnit || 'g';

    return {
      id: `usda-${item.fdcId}`,
      fdc_id: String(item.fdcId),
      name: item.description || 'Unknown food',
      brand: item.brandOwner || item.brandName || 'USDA Standard',
      serving_size: Math.round(servingSize * 10) / 10,
      serving_unit: servingUnit,
      calories: Math.max(0, Math.round(calories)),
      protein: Math.max(0, Math.round(protein * 10) / 10),
      carbs: Math.max(0, Math.round(carbs * 10) / 10),
      fats: Math.max(0, Math.round(fats * 10) / 10),
      fiber: fiber !== null ? Math.max(0, Math.round(fiber * 10) / 10) : null,
      sugar: sugar !== null ? Math.max(0, Math.round(sugar * 10) / 10) : null,
      saturated_fat: saturated_fat !== null ? Math.max(0, Math.round(saturated_fat * 10) / 10) : null,
      trans_fat: trans_fat !== null ? Math.max(0, Math.round(trans_fat * 10) / 10) : null,
      sodium: sodium !== null ? Math.round(sodium) : null,
      potassium: potassium !== null ? Math.round(potassium) : null,
      calcium: calcium !== null ? Math.round(calcium) : null,
      iron: iron !== null ? Math.round(iron * 10) / 10 : null,
      magnesium: magnesium !== null ? Math.round(magnesium) : null,
      phosphorus: phosphorus !== null ? Math.round(phosphorus) : null,
      zinc: zinc !== null ? Math.round(zinc * 10) / 10 : null,
      vitamin_a: vitamin_a !== null ? Math.round(vitamin_a) : null,
      vitamin_c: vitamin_c !== null ? Math.round(vitamin_c * 10) / 10 : null,
      vitamin_d: vitamin_d !== null ? Math.round(vitamin_d * 10) / 10 : null,
      vitamin_e: vitamin_e !== null ? Math.round(vitamin_e * 10) / 10 : null,
      vitamin_k: vitamin_k !== null ? Math.round(vitamin_k * 10) / 10 : null,
      thiamin: thiamin !== null ? Math.round(thiamin * 100) / 100 : null,
      riboflavin: riboflavin !== null ? Math.round(riboflavin * 100) / 100 : null,
      niacin: niacin !== null ? Math.round(niacin * 10) / 10 : null,
      vitamin_b6: vitamin_b6 !== null ? Math.round(vitamin_b6 * 100) / 100 : null,
      folate: folate !== null ? Math.round(folate) : null,
      vitamin_b12: vitamin_b12 !== null ? Math.round(vitamin_b12 * 10) / 10 : null,
      choline: choline !== null ? Math.round(choline * 10) / 10 : null,
      source: 'USDA FoodData Central',
      is_verified: true,
      data_quality: 'verified',
    };
  });

  setCachedSearch(cacheKey, results);
  return results;
}

/**
 * Searches Open Food Facts API with exponential backoff retries and timeout
 */
export async function searchOpenFoodFacts(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const cacheKey = `off_${trimmed.toLowerCase()}`;
  const cached = getCachedSearch(cacheKey);
  if (cached) {
    return cached;
  }

  const isDev = typeof window !== 'undefined' && window.location.hostname === 'localhost';
  const url = isDev
    ? `/api/off?search_terms=${encodeURIComponent(trimmed)}&search_simple=1&action=process&json=1&page_size=12`
    : `${OFF_DIRECT_URL}?search_terms=${encodeURIComponent(trimmed)}&search_simple=1&action=process&json=1&page_size=12`;

  const maxRetries = 1;
  const timeoutMs = 8000;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'FitFuelApp/2.0 (contact@fitfuel.app)' },
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.ok) {
        const data = await response.json();
        if (!data.products || !Array.isArray(data.products)) return [];

        const products = data.products
          .filter((p) => p.product_name && p.nutriments)
          .map((p) => {
            const nm = p.nutriments;
            const calories =
              nm['energy-kcal_100g'] ??
              (nm['energy_100g'] ? nm['energy_100g'] / 4.184 : 0);
            const protein = nm['proteins_100g'] ?? 0;
            const carbs = nm['carbohydrates_100g'] ?? 0;
            const fats = nm['fat_100g'] ?? 0;
            const fiber = nm['fiber_100g'] !== undefined ? nm['fiber_100g'] : null;
            const sugar = nm['sugars_100g'] !== undefined ? nm['sugars_100g'] : null;
            const satFat = nm['saturated-fat_100g'] !== undefined ? nm['saturated-fat_100g'] : null;
            const transFat = nm['trans-fat_100g'] !== undefined ? nm['trans-fat_100g'] : null;

            // In OFF, sodium is in grams per 100g -> convert to mg
            const sodiumG = nm['sodium_100g'];
            const sodium = sodiumG !== undefined && sodiumG !== null ? Math.round(sodiumG * 1000) : null;
            const potassiumG = nm['potassium_100g'];
            const potassium = potassiumG !== undefined && potassiumG !== null ? Math.round(potassiumG * 1000) : null;
            const calciumG = nm['calcium_100g'];
            const calcium = calciumG !== undefined && calciumG !== null ? Math.round(calciumG * 1000) : null;
            const ironG = nm['iron_100g'];
            const iron = ironG !== undefined && ironG !== null ? Math.round(ironG * 1000 * 10) / 10 : null;

            return {
              id: `off-${p.code || Math.random().toString(36).substr(2, 9)}`,
              barcode: p.code || null,
              name: p.product_name,
              brand: p.brands || 'Commercial Product',
              serving_size: 100,
              serving_unit: 'g',
              calories: Math.max(0, Math.round(Number(calories) || 0)),
              protein: Math.max(0, Math.round((Number(protein) || 0) * 10) / 10),
              carbs: Math.max(0, Math.round((Number(carbs) || 0) * 10) / 10),
              fats: Math.max(0, Math.round((Number(fats) || 0) * 10) / 10),
              fiber: fiber !== null ? Math.round(Number(fiber) * 10) / 10 : null,
              sugar: sugar !== null ? Math.round(Number(sugar) * 10) / 10 : null,
              saturated_fat: satFat !== null ? Math.round(Number(satFat) * 10) / 10 : null,
              trans_fat: transFat !== null ? Math.round(Number(transFat) * 10) / 10 : null,
              sodium,
              potassium,
              calcium,
              iron,
              source: 'Open Food Facts',
              is_verified: false,
              data_quality: 'commercial',
            };
          })
          .filter((item) => item.calories > 0 || item.protein > 0);

        setCachedSearch(cacheKey, products);
        return products;
      }
    } catch (err) {
      if (attempt < maxRetries && !err.name?.includes('AbortError')) {
        await new Promise((res) => setTimeout(res, 500));
      }
    }
  }

  return [];
}

/**
 * Main unified food search function
 * Combines: Custom Foods + Curated Verified Database + USDA + Open Food Facts
 * Resolves local results immediately while remote queries complete.
 */
export async function searchFoodDatabase(query, customFoods = [], onProgress = null) {
  const trimmed = (query || '').trim().toLowerCase();
  if (!trimmed) {
    return { results: [], source: '', error: null };
  }

  // 1. Immediately get local results (Custom foods + Curated database)
  const localResults = searchLocalFoods(trimmed, customFoods);
  if (onProgress && typeof onProgress === 'function') {
    onProgress(localResults);
  }

  let usdaResults = [];
  let offResults = [];
  let sourcesUsed = [];
  let apiError = null;

  if (localResults.length > 0) {
    sourcesUsed.push('Verified Database');
  }

  // 2. Query USDA FoodData Central
  try {
    usdaResults = await searchUSDA(trimmed);
    if (usdaResults.length > 0) {
      sourcesUsed.push('USDA FoodData Central');
    }
  } catch (usdaErr) {
    console.warn('USDA search error:', usdaErr.message);
  }

  // 3. Supplement with Open Food Facts if USDA returned < 4 results or failed
  if (usdaResults.length < 4) {
    try {
      offResults = await searchOpenFoodFacts(trimmed);
      if (offResults.length > 0) {
        sourcesUsed.push('Open Food Facts');
      }
    } catch (offErr) {
      console.warn('Open Food Facts search error:', offErr.message);
    }
  }

  if (sourcesUsed.length === 0) {
    apiError = 'External APIs unavailable. You can use verified staples or add custom foods.';
  }

  // Combine and deduplicate
  const combined = [...localResults, ...usdaResults, ...offResults];
  const seenNames = new Set();
  const seenIds = new Set();
  const deduped = [];

  for (const item of combined) {
    const nameKey = (item.name || '').toLowerCase().trim();
    const idKey = item.barcode || item.fdc_id || item.id;

    if (idKey && seenIds.has(idKey)) continue;
    if (seenNames.has(nameKey)) continue;

    if (idKey) seenIds.add(idKey);
    seenNames.add(nameKey);
    deduped.push(item);
  }

  return {
    results: deduped,
    source: sourcesUsed.join(' + ') || 'Curated Database',
    error: apiError,
  };
}

/**
 * Health check utility to test active APIs
 */
export async function testNutritionApis() {
  const status = {
    usda: { connected: false, latencyMs: 0, error: null, category: 'unknown', details: '', count: 0 },
    openFoodFacts: { connected: false, latencyMs: 0, error: null, category: 'unknown', details: '', count: 0 },
  };

  const t0 = Date.now();
  try {
    const res = await searchUSDA('oats');
    status.usda.latencyMs = Date.now() - t0;
    if (Array.isArray(res) && res.length > 0) {
      status.usda.connected = true;
      status.usda.count = res.length;
      status.usda.category = 'ok';
      status.usda.details = `Connected (${status.usda.latencyMs} ms) — ${res.length} live USDA foods retrieved`;
    } else {
      status.usda.connected = false;
      status.usda.category = 'empty_result';
      status.usda.details = 'Query succeeded but returned 0 items';
    }
  } catch (err) {
    status.usda.latencyMs = Date.now() - t0;
    status.usda.error = err.message;
    status.usda.category = 'network_error';
    status.usda.details = err.message;
  }

  const t1 = Date.now();
  try {
    const res = await searchOpenFoodFacts('oats');
    status.openFoodFacts.latencyMs = Date.now() - t1;
    if (Array.isArray(res) && res.length > 0) {
      status.openFoodFacts.connected = true;
      status.openFoodFacts.count = res.length;
      status.openFoodFacts.category = 'ok';
      status.openFoodFacts.details = `Connected (${status.openFoodFacts.latencyMs} ms) — ${res.length} products retrieved`;
    } else {
      status.openFoodFacts.connected = false;
      status.openFoodFacts.category = 'empty_result';
      status.openFoodFacts.details = 'Query succeeded but returned 0 products';
    }
  } catch (err) {
    status.openFoodFacts.latencyMs = Date.now() - t1;
    status.openFoodFacts.error = err.message;
    status.openFoodFacts.category = 'network_error';
    status.openFoodFacts.details = err.message;
  }

  return status;
}

const { getAllSettings, upsertSetting } = require('./db');

function getJakartaDateStr() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function searchPrayerCities(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const data = await fetchJsonWithTimeout(
    `https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(q)}`
  );
  return Array.isArray(data?.data) ? data.data : [];
}

async function fetchFromMyQuran(cityId, dateStr) {
  const data = await fetchJsonWithTimeout(
    `https://api.myquran.com/v2/sholat/jadwal/${encodeURIComponent(cityId)}/${dateStr}`
  );
  const j = data?.data?.jadwal;
  if (!j) throw new Error('Jadwal MyQuran tidak tersedia');
  return {
    source: 'Kemenag RI (MyQuran API)',
    city_id: String(data.data.id || cityId),
    location: `${data.data.lokasi || 'Wilayah Pekon'}${data.data.daerah ? `, ${data.data.daerah}` : ''}`,
    date: dateStr,
    tanggal_label: j.tanggal || dateStr,
    imsak: j.imsak,
    subuh: j.subuh,
    terbit: j.terbit,
    dhuha: j.dhuha,
    dzuhur: j.dzuhur,
    ashar: j.ashar,
    maghrib: j.maghrib,
    isya: j.isya,
  };
}

async function fetchFromAladhan(lat, lng, dateStr, label) {
  const [y, m, d] = dateStr.split('-');
  const data = await fetchJsonWithTimeout(
    `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&method=20`
  );
  const t = data?.data?.timings;
  if (!t) throw new Error('Jadwal Aladhan tidak tersedia');
  const clean = (v) => String(v || '').split(' ')[0];
  return {
    source: 'Kemenag RI (Koordinat Aladhan API)',
    city_id: '',
    location: label || 'Koordinat Pekon',
    date: dateStr,
    tanggal_label: data?.data?.date?.readable || dateStr,
    imsak: clean(t.Imsak),
    subuh: clean(t.Fajr),
    terbit: clean(t.Sunrise),
    dhuha: '',
    dzuhur: clean(t.Dhuhr),
    ashar: clean(t.Asr),
    maghrib: clean(t.Maghrib),
    isya: clean(t.Isha),
  };
}

async function resolveCityIdFromKabupaten(kabupaten) {
  if (!kabupaten) return null;
  const cleaned = String(kabupaten).replace(/^kab\.?\s*/i, '').trim();
  const candidates = await searchPrayerCities(cleaned).catch(() => []);
  if (candidates.length > 0) return candidates[0];
  return null;
}

async function getAutomaticPrayerTimes({ forceRefresh = false } = {}) {
  const settings = await getAllSettings();
  const config = settings.prayer_config || {
    mode: 'auto',
    city_id: '1008',
    city_name: 'KAB. PESISIR BARAT, LAMPUNG',
  };
  const manualTimes = settings.prayer_times || {
    location: `Kab. ${settings.kabupaten || 'Pesisir Barat'} (WIB)`,
    imsak: '04:20',
    subuh: '04:30',
    dzuhur: '12:09',
    ashar: '15:35',
    maghrib: '18:21',
    isya: '19:36',
  };

  if (config.mode === 'manual') {
    return {
      ...manualTimes,
      mode: 'manual',
      source: 'Pengaturan Manual Admin',
      date: getJakartaDateStr(),
    };
  }

  const today = getJakartaDateStr();
  let targetCityId = config.city_id || '';
  const lat = Number(settings.map_lat) || -5.0683;
  const lng = Number(settings.map_lng) || 103.925;
  const cache = settings.prayer_cache;

  if (
    !forceRefresh &&
    cache &&
    cache.date === today &&
    cache.city_id === targetCityId &&
    Number(cache.lat) === lat &&
    Number(cache.lng) === lng &&
    cache.subuh
  ) {
    return { ...cache, mode: 'auto' };
  }

  try {
    if (!targetCityId && settings.kabupaten) {
      const found = await resolveCityIdFromKabupaten(settings.kabupaten);
      if (found) {
        targetCityId = String(found.id);
        await upsertSetting(
          'prayer_config',
          { ...config, city_id: targetCityId, city_name: found.lokasi },
          'modules'
        );
      }
    }

    let fresh;
    if (targetCityId) {
      try {
        fresh = await fetchFromMyQuran(targetCityId, today);
      } catch {
        fresh = await fetchFromAladhan(lat, lng, today, `Kab. ${settings.kabupaten || 'Pesisir Barat'}`);
      }
    } else {
      fresh = await fetchFromAladhan(lat, lng, today, `Kab. ${settings.kabupaten || 'Pesisir Barat'}`);
    }

    const cachedPayload = {
      ...fresh,
      city_id: targetCityId,
      lat,
      lng,
    };
    await upsertSetting('prayer_cache', cachedPayload, 'modules');
    return { ...cachedPayload, mode: 'auto' };
  } catch {
    if (cache && cache.subuh) {
      return { ...cache, mode: 'auto', stale: true };
    }
    return {
      ...manualTimes,
      mode: 'auto',
      source: 'Fallback Offline',
      date: today,
    };
  }
}

module.exports = {
  getJakartaDateStr,
  searchPrayerCities,
  getAutomaticPrayerTimes,
};

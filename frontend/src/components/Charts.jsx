import { useEffect, useRef } from 'react';
import L from 'leaflet';

export function DonutChart({ items = [], colors = ['#0f766e', '#0284c7', '#d97706', '#7c3aed', '#e11d48', '#10b981'] }) {
  const total = items.reduce((acc, i) => acc + (Number(i.value) || 0), 0);
  if (!total) {
    return <div className="text-center text-sm text-slate-400 py-8">Belum ada data grafik</div>;
  }

  let cumulative = 0;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0">
        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
          <circle cx="90" cy="90" r={radius} fill="transparent" stroke="#f1f5f9" strokeWidth="22" />
          {items.map((item, idx) => {
            const val = Number(item.value) || 0;
            const pct = val / total;
            const dash = pct * circumference;
            const offset = -cumulative * circumference;
            cumulative += pct;
            return (
              <circle
                key={item.label}
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke={colors[idx % colors.length]}
                strokeWidth="22"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-slate-500">Total</span>
          <span className="text-xl font-extrabold text-slate-800">{total.toLocaleString('id-ID')}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {items.map((item, idx) => {
          const val = Number(item.value) || 0;
          const pct = ((val / total) * 100).toFixed(1);
          return (
            <div key={item.label} className="flex items-center justify-between text-sm gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: colors[idx % colors.length] }}
                />
                <span className="truncate text-slate-700">{item.label}</span>
              </div>
              <span className="font-semibold text-slate-800 whitespace-nowrap">
                {val.toLocaleString('id-ID')} <span className="text-slate-400 font-normal">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarList({ items = [], color = 'var(--pekon-primary)' }) {
  const max = Math.max(1, ...items.map((i) => Number(i.value) || 0));
  const total = items.reduce((acc, i) => acc + (Number(i.value) || 0), 0);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const val = Number(item.value) || 0;
        const widthPct = Math.round((val / max) * 100);
        const sharePct = total ? ((val / total) * 100).toFixed(1) : '0.0';
        return (
          <div key={item.label}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-slate-700">{item.label}</span>
              <span className="text-slate-600 font-semibold">
                {val.toLocaleString('id-ID')} <span className="text-xs text-slate-400">({sharePct}%)</span>
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${widthPct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function PekonMap({ center = [-5.0683, 103.925], zoom = 14, places = [], height = '360px' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current).setView(center, zoom);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const categoryColors = {
      kantor: '#0f766e',
      wisata: '#d97706',
      kesehatan: '#dc2626',
      pendidikan: '#2563eb',
      ibadah: '#7c3aed',
      umkm: '#059669',
    };

    if (places.length === 0) {
      L.circleMarker(center, {
        radius: 10,
        color: '#0f766e',
        fillColor: '#0f766e',
        fillOpacity: 0.7,
      })
        .addTo(map)
        .bindPopup('<b>Kantor Pekon</b>');
    } else {
      places.forEach((p) => {
        const c = categoryColors[p.category] || '#0f766e';
        const marker = L.circleMarker([Number(p.lat), Number(p.lng)], {
          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: c,
          fillOpacity: 0.9,
        }).addTo(map);

        marker.bindPopup(`
          <div style="min-width:180px">
            <strong style="font-size:13px;color:#0f172a">${p.name}</strong><br/>
            <span style="font-size:11px;color:#0f766e;text-transform:uppercase;font-weight:700">${p.category}</span><br/>
            <p style="font-size:12px;margin:4px 0;color:#475569">${p.address || ''}</p>
            ${p.ticket_info ? `<div style="font-size:11px;color:#64748b">Info: ${p.ticket_info}</div>` : ''}
          </div>
        `);
      });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [center[0], center[1], zoom, JSON.stringify(places)]);

  return <div ref={containerRef} style={{ height }} className="w-full rounded-xl overflow-hidden border border-slate-200" />;
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Crosshair, CloudRain, Flame, Activity, Shield, Map as MapIcon } from 'lucide-react';
import { useThreatTheme } from '../../context/ThreatThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { fetchRainViewerLatestTileUrl } from '../../services/api';

const CARTO_API_KEY = 'cb1_5s55_1_92aa48ae2cf7845e872691f2';
const CARTO_VECTOR_STYLE = `https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json?key=${CARTO_API_KEY}`;
const CARTO_RASTER_TILES = `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${CARTO_API_KEY}`;

const SAFE_SHELTERS = [
  { name: 'Vijayapura Drought Relief & Fodder Hub', lat: 16.845, lon: 75.73, type: 'Water & Fodder Tanker' },
  { name: 'Bagalkote Command & Borewell Depot', lat: 16.19, lon: 75.71, type: 'Water Relief Point' },
  { name: 'Kalaburagi Regional Disaster Center', lat: 17.34, lon: 76.84, type: 'District Safe Shelter' },
  { name: 'Belagavi Flood & Relief Shelter', lat: 15.86, lon: 74.51, type: 'Multi-Hazard Shelter' },
  { name: 'Karwar High-Ground Tsunami Shelter (+45m)', lat: 14.82, lon: 74.16, type: 'Coastal Tsunami Shelter' },
  { name: 'Mangaluru Elevated Evacuation Camp', lat: 12.92, lon: 74.88, type: 'Coastal Safe Zone' },
];

type BasemapMode = 'vector' | 'raster' | 'satellite';

function buildRasterOrSatelliteStyle(mode: 'raster' | 'satellite'): maplibregl.StyleSpecification {
  if (mode === 'raster') {
    return {
      version: 8,
      sources: {
        cartoVoyagerRaster: {
          type: 'raster',
          tiles: [CARTO_RASTER_TILES],
          tileSize: 256,
          attribution: '© CARTO © OpenStreetMap',
        },
      },
      layers: [
        {
          id: 'carto-voyager-raster-layer',
          type: 'raster',
          source: 'cartoVoyagerRaster',
        },
      ],
    };
  }
  return {
    version: 8,
    sources: {
      esriSatellite: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        attribution: 'ESRI World Imagery',
      },
      cartoLabels: {
        type: 'raster',
        tiles: [`https://basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png?key=${CARTO_API_KEY}`],
        tileSize: 256,
        attribution: '© CARTO',
      },
    },
    layers: [
      { id: 'esri-satellite-layer', type: 'raster', source: 'esriSatellite' },
      { id: 'carto-labels-layer', type: 'raster', source: 'cartoLabels', paint: { 'raster-opacity': 0.9 } },
    ],
  };
}

export const EarthGlobe3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [styleVersion, setStyleVersion] = useState(0);

  const { drought, alertsData } = useThreatTheme();
  const { t } = useLanguage();

  const [basemap, setBasemap] = useState<BasemapMode>('vector');
  const [showDrought, setShowDrought] = useState(true);
  const [showRainRadar, setShowRainRadar] = useState(false);
  const [showSeismic, setShowSeismic] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [rainTileUrl, setRainTileUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchRainViewerLatestTileUrl().then(setRainTileUrl);
  }, []);

  const attachCustomLayers = useCallback((map: maplibregl.Map) => {
    try {
      map.setProjection({ type: 'globe' });
    } catch {
      // Fallback gracefully if WebGL driver limits globe projection
    }

    if (!map.getSource('nk-drought')) {
      map.addSource('nk-drought', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'nk-drought-fill',
        type: 'fill',
        source: 'nk-drought',
        paint: {
          'fill-color': ['get', 'colorHex'],
          'fill-opacity': 0.45,
        },
      });
      map.addLayer({
        id: 'nk-drought-outline',
        type: 'line',
        source: 'nk-drought',
        paint: {
          'line-color': ['get', 'colorHex'],
          'line-width': 2.2,
        },
      });
    }

    if (!map.getSource('seismic-quakes')) {
      map.addSource('seismic-quakes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'seismic-circles',
        type: 'circle',
        source: 'seismic-quakes',
        paint: {
          'circle-radius': ['+', 5, ['*', ['get', 'magnitude'], 1.6]],
          'circle-color': [
            'case',
            ['==', ['get', 'tsunamiWarning'], true],
            '#ef4444',
            '#f59e0b',
          ],
          'circle-opacity': 0.82,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });
    }

    if (!map.getSource('safe-shelters')) {
      map.addSource('safe-shelters', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: SAFE_SHELTERS.map((s) => ({
            type: 'Feature',
            properties: { name: s.name, type: s.type },
            geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
          })),
        },
      });
      map.addLayer({
        id: 'shelter-circles',
        type: 'circle',
        source: 'safe-shelters',
        paint: {
          'circle-radius': 7,
          'circle-color': '#10b981',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ecfdf5',
        },
      });
    }

    setStyleVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [76.0, 16.2],
      zoom: 2.3,
      pitch: 20,
      style: CARTO_VECTOR_STYLE,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    map.on('style.load', () => {
      attachCustomLayers(map);
    });

    map.on('error', () => {
      // If vector style fails (e.g. offline), fall back cleanly to raster tiles
      if (basemap === 'vector') {
        setBasemap('raster');
      }
    });

    map.on('click', 'nk-drought-fill', (e) => {
      const p = e.features?.[0]?.properties;
      if (!p) return;
      new maplibregl.Popup()
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="color:#0f172a;font-family:sans-serif;max-width:230px;">
            <strong style="font-size:14px;">${p.name} (${p.knName})</strong><br/>
            <span style="display:inline-block;margin:4px 0;padding:2px 6px;border-radius:4px;background:${p.colorHex};color:#fff;font-size:11px;font-weight:bold;">
              ${p.severity} Drought (${p.droughtScore}/100)
            </span><br/>
            <div style="font-size:12px;margin-top:4px;">
              Soil Moisture: <b>${p.soilMoisturePct}%</b><br/>
              30d Rain: <b>${p.rainfall30dMm} mm</b> (${p.rainfallDeficitPct}% deficit)<br/>
              ET₀: <b>${p.et0DailyMm} mm/d</b> • Dry: <b>${p.daysSinceRain}d</b>
            </div>
            <div style="font-size:11px;margin-top:6px;color:#334155;">${p.irrigationAdvice}</div>
          </div>`
        )
        .addTo(map);
    });

    map.on('click', 'seismic-circles', (e) => {
      const p = e.features?.[0]?.properties;
      if (!p) return;
      new maplibregl.Popup()
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="color:#0f172a;font-family:sans-serif;max-width:210px;">
            <strong>M${p.magnitude} Earthquake</strong><br/>
            <span style="font-size:12px;">${p.place}</span><br/>
            <span style="font-size:11px;">Depth: ${p.depthKm} km</span><br/>
            ${
              p.tsunamiWarning
                ? '<b style="color:#dc2626;font-size:12px;">TSUNAMI WATCH ACTIVE</b>'
                : '<span style="color:#475569;font-size:11px;">Informational seismic feed</span>'
            }
          </div>`
        )
        .addTo(map);
    });

    map.on('click', 'shelter-circles', (e) => {
      const p = e.features?.[0]?.properties;
      if (!p) return;
      new maplibregl.Popup()
        .setLngLat(e.lngLat)
        .setHTML(
          `<div style="color:#0f172a;font-family:sans-serif;">
            <strong>${p.name}</strong><br/>
            <span style="font-size:12px;color:#059669;">${p.type}</span>
          </div>`
        )
        .addTo(map);
    });

    ['nk-drought-fill', 'seismic-circles', 'shelter-circles'].forEach((layerId) => {
      map.on('mouseenter', layerId, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', layerId, () => {
        map.getCanvas().style.cursor = '';
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [attachCustomLayers]);

  // Switch basemap style cleanly
  const switchBasemap = (next: BasemapMode) => {
    setBasemap(next);
    const map = mapRef.current;
    if (!map) return;
    if (next === 'vector') {
      map.setStyle(CARTO_VECTOR_STYLE);
    } else {
      map.setStyle(buildRasterOrSatelliteStyle(next));
    }
  };

  // Sync Drought GeoJSON
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleVersion === 0 || !drought?.geojson) return;
    const src = map.getSource('nk-drought') as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(drought.geojson as any);
    }
  }, [drought, styleVersion]);

  // Sync Seismic Events GeoJSON
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleVersion === 0) return;
    const src = map.getSource('seismic-quakes') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    const events = alertsData?.seismicEvents || [];
    src.setData({
      type: 'FeatureCollection',
      features: events.map((ev) => ({
        type: 'Feature',
        properties: {
          magnitude: ev.magnitude,
          place: ev.place,
          depthKm: ev.depthKm,
          tsunamiWarning: ev.tsunamiWarning,
        },
        geometry: {
          type: 'Point',
          coordinates: [ev.longitude, ev.latitude],
        },
      })),
    });
  }, [alertsData, styleVersion]);

  // Layer Visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleVersion === 0) return;
    const vis = (b: boolean) => (b ? 'visible' : 'none');
    if (map.getLayer('nk-drought-fill')) {
      map.setLayoutProperty('nk-drought-fill', 'visibility', vis(showDrought));
      map.setLayoutProperty('nk-drought-outline', 'visibility', vis(showDrought));
    }
    if (map.getLayer('seismic-circles')) {
      map.setLayoutProperty('seismic-circles', 'visibility', vis(showSeismic));
    }
    if (map.getLayer('shelter-circles')) {
      map.setLayoutProperty('shelter-circles', 'visibility', vis(showShelters));
    }
  }, [showDrought, showSeismic, showShelters, styleVersion]);

  // RainViewer Radar Layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleVersion === 0 || !rainTileUrl) return;
    if (!map.getSource('rainviewer-radar')) {
      map.addSource('rainviewer-radar', {
        type: 'raster',
        tiles: [rainTileUrl],
        tileSize: 256,
      });
      map.addLayer({
        id: 'rainviewer-radar-layer',
        type: 'raster',
        source: 'rainviewer-radar',
        paint: { 'raster-opacity': 0.6 },
      });
    }
    if (map.getLayer('rainviewer-radar-layer')) {
      map.setLayoutProperty(
        'rainviewer-radar-layer',
        'visibility',
        showRainRadar ? 'visible' : 'none'
      );
    }
  }, [showRainRadar, rainTileUrl, styleVersion]);

  const flyToNorthKarnataka = () => {
    mapRef.current?.flyTo({
      center: [76.05, 16.35],
      zoom: 6.6,
      pitch: 36,
      bearing: 8,
      duration: 1800,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={flyToNorthKarnataka}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs md:text-sm shadow-lg transition cursor-pointer"
          >
            <Crosshair className="w-4 h-4 shrink-0" />
            <span>{t('globe.focusNK')}</span>
          </button>

          {/* Basemap Switcher (Carto Vector / Carto Raster / Satellite) */}
          <div className="inline-flex items-center rounded-xl bg-slate-900/90 border border-white/10 p-0.5 text-[11px]">
            <MapIcon className="w-3.5 h-3.5 text-sky-400 mx-1.5" />
            {(
              [
                { id: 'vector', label: 'Voyager 3D' },
                { id: 'raster', label: 'Raster' },
                { id: 'satellite', label: 'Satellite' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchBasemap(m.id)}
                className={`px-2 py-1 rounded-lg font-semibold transition cursor-pointer ${
                  basemap === m.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowDrought((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
              showDrought
                ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                : 'bg-slate-900/70 border-white/10 text-slate-400'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{t('globe.droughtLayer')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRainRadar((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
              showRainRadar
                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                : 'bg-slate-900/70 border-white/10 text-slate-400'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span>{t('globe.rainRadar')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSeismic((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
              showSeismic
                ? 'bg-red-500/25 border-red-400 text-red-200'
                : 'bg-slate-900/70 border-white/10 text-slate-400'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{t('globe.seismicLayer')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShelters((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
              showShelters
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-slate-900/70 border-white/10 text-slate-400'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{t('globe.sheltersLayer')}</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl h-[52vh] sm:h-[60vh] min-h-[340px] bg-slate-950">
        <div ref={containerRef} className="w-full h-full" />

        <div className="absolute bottom-2.5 left-2.5 glass-card rounded-xl px-2.5 py-1.5 text-[10px] sm:text-[11px] text-slate-200 pointer-events-none">
          <div className="font-bold text-white mb-0.5">Drought Severity</div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-600" /> Normal</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" /> Mild</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-600" /> Moderate</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-700" /> Severe</span>
          </div>
        </div>
      </div>
    </div>
  );
};

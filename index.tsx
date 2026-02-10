
import React, { useEffect, useState, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom/client';
import L from 'leaflet';
import { TreeData, getSpeciesColor, getImageUrl } from './types';
import { Gallery } from './Gallery';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { LiveFeed } from './components/LiveFeed';
import Sidebar from './components/Sidebar';
import HeightAnalysis from './components/HeightAnalysis';
import { MONTANA_BOUNDARY } from './constants/boundaryData';
import { ViewSelector } from './components/ViewSelector';
import { LastPointNotification } from './components/LastPointNotification';
import { SpeciesLegend } from './components/SpeciesLegend';
import { SelectionStats } from './components/SelectionStats';
import { EditPanel } from './components/EditPanel';
import { getAIInsights } from './services/geminiService';

// Gunakan URL Deployment terbaru Anda
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyuoyTiZ9u8gJHuxZpVB-EWsuCS_ctjZNmCaivj-zt-g4Fr-CuOsPQUudDlEOIQBeLo6Q/exec';
const REFRESH_INTERVAL = 30000; 

const isPointInPolygon = (point: [number, number], vs: [number, number][]) => {
  const x = point[0], y = point[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0], yi = vs[i][1];
    const xj = vs[j][0], yj = vs[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

const App: React.FC = () => {
  const [data, setData] = useState<TreeData[]>([]);
  const [filteredData, setFilteredData] = useState<TreeData[]>([]);
  const [activeSpeciesFilter, setActiveSpeciesFilter] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'pc' | 'mobile' | 'unset'>('unset');
  const [syncProgress, setSyncProgress] = useState(0);
  
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [selectionPoints, setSelectionPoints] = useState<L.LatLng[]>([]);
  const [selectedTrees, setSelectedTrees] = useState<TreeData[] | null>(null);

  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isHeightAnalysisOpen, setIsHeightAnalysisOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pohonIdToEdit, setPohonIdToEdit] = useState<string>('');
  const [showBoundary, setShowBoundary] = useState(true);
  
  const [activeTreeDetail, setActiveTreeDetail] = useState<TreeData | null>(null);
  const [isLiveFeedVisible, setIsLiveFeedVisible] = useState(true);
  const [aiInsight, setAiInsight] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const pulseRef = useRef<L.LayerGroup | null>(null);
  const boundaryRef = useRef<L.GeoJSON | null>(null);
  const selectionPolyRef = useRef<L.Polygon | null>(null);
  const selectionMarkersRef = useRef<L.CircleMarker[]>([]);
  const prevDataCount = useRef<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem('montana_view_mode') as 'pc' | 'mobile';
    if (saved) setViewMode(saved);
  }, []);

  const handleSelectMode = (mode: 'pc' | 'mobile') => {
    setViewMode(mode);
    localStorage.setItem('montana_view_mode', mode);
  };

  const calculateCarbon = (height: number) => {
    const hInMeter = height / 100;
    const dbh = 0.65 * Math.pow(hInMeter, 0.92);
    const biomass = 0.0509 * Math.pow(dbh, 2) * hInMeter;
    return (biomass * 0.47); // Kg Carbon
  };

  const parseCoord = (val: any) => {
    if (typeof val === 'number') return val;
    return parseFloat(String(val || '0').replace(',', '.'));
  };

  const renderMarkers = useCallback((items: TreeData[]) => {
    if (!markersRef.current || !pulseRef.current || !mapRef.current) return;
    markersRef.current.clearLayers();
    pulseRef.current.clearLayers();

    const displayData = activeSpeciesFilter 
      ? items.filter(t => t.Tanaman === activeSpeciesFilter)
      : items;

    displayData.forEach((item) => {
      const lat = parseCoord(item.X);
      const lon = parseCoord(item.Y);

      if (!isNaN(lat) && !isNaN(lon)) {
        const color = getSpeciesColor(item.Tanaman);
        const isNew = items.indexOf(item) >= prevDataCount.current && prevDataCount.current > 0;

        const marker = L.circleMarker([lat, lon], {
          radius: viewMode === 'mobile' ? 9 : 7,
          fillColor: color,
          color: 'white',
          weight: 2,
          fillOpacity: 0.9,
          className: isNew ? 'marker-new-ping' : ''
        });

        marker.on('click', () => {
          setActiveTreeDetail(item);
        });

        marker.bindPopup(`
          <div class="flex flex-col">
            <div class="relative h-32 w-full popup-image-container">
              <img src="${getImageUrl(item, 'small')}" class="h-full w-full object-cover" onerror="this.src='https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=300'" />
              <div class="absolute bottom-2 left-2 px-2 py-0.5 bg-red-600 text-white text-[8px] font-black rounded uppercase shadow-lg">ID: ${item["No Pohon"]}</div>
            </div>
            <div class="p-4">
              <h4 class="text-[11px] font-black uppercase text-slate-800 tracking-tight">${item.Tanaman}</h4>
              <p class="text-[9px] text-slate-500 font-bold mt-1 uppercase">Pengawas: ${item.Pengawas || 'N/A'}</p>
            </div>
          </div>
        `, { className: 'modern-popup', maxWidth: 220 });
        
        markersRef.current?.addLayer(marker);

        if (items.indexOf(item) === items.length - 1) {
          const icon = L.divIcon({ 
            className: 'pulse-marker', 
            iconSize: [40, 40], 
            iconAnchor: [20, 20],
            html: `<div style="color: ${color}; width:100%; height:100%; border-radius:50%; position: relative;">
                     <div class="last-point-label">#${item["No Pohon"]} - ${item.Pengawas}</div>
                   </div>`
          });
          L.marker([lat, lon], { icon, zIndexOffset: 2000 }).addTo(pulseRef.current!);
        }
      }
    });
  }, [viewMode, activeSpeciesFilter]);

  const loadData = async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    try {
      const response = await fetch(`${APPS_SCRIPT_URL}?t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors',
        headers: { 'Accept': 'application/json' }
      });
      
      if (!response.ok) throw new Error("Network response was not ok");
      
      const json: TreeData[] = await response.json();
      const processed = json.map(item => ({
        ...item, 
        carbon: calculateCarbon(Number(item.Tinggi)),
        co2e: calculateCarbon(Number(item.Tinggi)) * (44/12),
        vol: 0
      }));

      setData(processed);
      setFilteredData(processed);
      renderMarkers(processed);
      
      if (!isSilent && processed.length > 0 && prevDataCount.current === 0) {
        setActiveTreeDetail(processed[processed.length - 1]);
        setIsAiLoading(true);
        getAIInsights(processed).then(res => { setAiInsight(res); setIsAiLoading(false); });
      }
      
      prevDataCount.current = processed.length;
    } catch (e) { 
      console.error("Error loading data:", e);
      if (!isSilent) alert("Gagal mengambil data. Pastikan URL Apps Script benar dan akses disetel ke 'Anyone'.");
    }
    setIsLoading(false);
  };

  const handleDelete = async (id: string): Promise<boolean> => {
    try {
      // Menggunakan no-cors karena Apps Script sering bermasalah dengan CORS POST dari domain lain
      // Namun, agar data terhapus, kita harus pastikan request terkirim dengan benar
      const response = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'delete', pohonId: id.trim() })
      });

      setActiveTreeDetail(null);
      setTimeout(() => loadData(true), 2500);
      return true;
    } catch (e) {
      console.error("Delete error:", e);
      return false;
    }
  };

  const handleOpenDeletePanel = (id: string) => {
    setPohonIdToEdit(id);
    setIsEditOpen(true);
  };

  useEffect(() => {
    if (viewMode === 'unset') return;
    const timer = setInterval(() => { loadData(true); setSyncProgress(0); }, REFRESH_INTERVAL);
    const progressTimer = setInterval(() => { setSyncProgress(prev => (prev >= 100 ? 0 : prev + (100 / (REFRESH_INTERVAL / 100)))); }, 100);
    return () => { clearInterval(timer); clearInterval(progressTimer); };
  }, [viewMode]);

  useEffect(() => {
    if (viewMode !== 'unset' && !mapRef.current) {
      const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([-2.979129, 115.199507], 15);
      L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', { maxZoom: 20 }).addTo(map);
      markersRef.current = L.layerGroup().addTo(map);
      pulseRef.current = L.layerGroup().addTo(map);
      boundaryRef.current = L.geoJSON(MONTANA_BOUNDARY as any, {
        style: (f) => ({ color: f?.properties?.Status === 'REALISASI' ? '#10b981' : '#f43f5e', weight: 3, fillOpacity: 0.1 })
      }).addTo(map);
      mapRef.current = map;
      loadData();
    }
  }, [viewMode]);

  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    const onMapClick = (e: L.LeafletMouseEvent) => {
      if (!isDrawingMode) return;
      const newPoints = [...selectionPoints, e.latlng];
      setSelectionPoints(newPoints);
      const node = L.circleMarker(e.latlng, { radius: 5, fillColor: '#3b82f6', color: 'white', weight: 2, fillOpacity: 1 }).addTo(map);
      selectionMarkersRef.current.push(node);
      if (selectionPolyRef.current) {
        selectionPolyRef.current.setLatLngs(newPoints);
      } else {
        selectionPolyRef.current = L.polygon(newPoints, { color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.3, weight: 4, dashArray: '8, 12' }).addTo(map);
      }
    };
    map.on('click', onMapClick);
    return () => { map.off('click', onMapClick); };
  }, [isDrawingMode, selectionPoints]);

  const handleStartDrawing = () => {
    setIsDrawingMode(true);
    setSelectionPoints([]);
    setSelectedTrees(null);
    setActiveTreeDetail(null);
    clearSelectionLayers();
  };

  const clearSelectionLayers = () => {
    if (selectionPolyRef.current) { selectionPolyRef.current.remove(); selectionPolyRef.current = null; }
    selectionMarkersRef.current.forEach(m => m.remove());
    selectionMarkersRef.current = [];
  };

  const handleFinishDrawing = () => {
    if (selectionPoints.length < 3) { alert("Pilih minimal 3 titik!"); return; }
    setIsDrawingMode(false);
    const polygonCoords: [number, number][] = selectionPoints.map(p => [p.lat, p.lng]);
    const results = data.filter(tree => {
      const lat = parseCoord(tree.X);
      const lon = parseCoord(tree.Y);
      return isPointInPolygon([lat, lon], polygonCoords);
    });
    setSelectedTrees(results);
    clearSelectionLayers();
  };

  const handleCancelDrawing = () => {
    setIsDrawingMode(false);
    setSelectionPoints([]);
    setSelectedTrees(null);
    clearSelectionLayers();
  };

  const handleFocusTree = (t: TreeData) => {
    const lat = parseCoord(t.X);
    const lon = parseCoord(t.Y);
    if (mapRef.current) {
      mapRef.current.setView([lat, lon], 19, { animate: true, duration: 1.5 });
      markersRef.current?.eachLayer((layer: any) => {
        if (layer.getLatLng && Math.abs(layer.getLatLng().lat - lat) < 0.00001 && Math.abs(layer.getLatLng().lng - lon) < 0.00001) {
          layer.openPopup();
        }
      });
    }
    setActiveTreeDetail(t);
  };

  if (viewMode === 'unset') return <ViewSelector onSelect={handleSelectMode} />;

  return (
    <div className={`relative h-screen w-screen bg-slate-950 font-sans overflow-hidden flex flex-col ${viewMode === 'mobile' ? 'mobile-view' : ''}`}>
      <div id="map" className="absolute inset-0 z-0 saturate-[1.2] brightness-[0.85]" />

      <div className="fixed top-0 left-0 h-1 bg-blue-500 z-[9999] transition-all duration-100 ease-linear shadow-[0_0_15px_rgba(59,130,246,1)]" style={{ width: `${syncProgress}%` }} />

      {/* HEADER PC */}
      {viewMode === 'pc' && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000] w-[95%] max-w-7xl">
          <div className="glass px-6 py-4 rounded-[2.5rem] flex items-center justify-between shadow-2xl border-white/50 relative overflow-hidden">
            <div className="flex items-center gap-4">
              <div className="bg-blue-600 p-2.5 rounded-2xl shadow-xl">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </div>
              <h1 className="font-black text-slate-900 text-lg uppercase italic tracking-tight">MONTANA <span className="text-blue-600">MISSION CONTROL</span></h1>
            </div>
            <div className="flex gap-2">
              <button onClick={handleStartDrawing} className={`flex items-center gap-2 px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-xl tracking-wider transition-all border border-white/20 ${isDrawingMode ? 'bg-blue-500 text-white' : 'bg-slate-900 text-white hover:scale-105'}`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                Seleksi Area
              </button>
              <button onClick={() => setIsDashboardOpen(true)} className="bg-emerald-600 text-white px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-emerald-500 transition-all">Analisis</button>
              <button onClick={() => setIsHeightAnalysisOpen(true)} className="bg-blue-600 text-white px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-blue-500 transition-all">Tinggi</button>
              <button onClick={() => setIsGalleryOpen(true)} className="bg-slate-800 text-white px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase shadow-xl hover:bg-slate-700 transition-all">Galeri</button>
              <button onClick={() => setViewMode('unset')} className="bg-white/50 px-5 py-3.5 rounded-2xl text-[10px] font-black uppercase border border-slate-200 shadow-xl hover:bg-white transition-all">Mode</button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER HP */}
      {viewMode === 'mobile' && (
        <div className="fixed top-4 left-4 right-4 z-[1000]">
          <div className="glass px-5 py-3 rounded-3xl flex items-center justify-between shadow-2xl border-white/50">
             <div className="flex items-center gap-3">
               <div className="bg-blue-600 p-2 rounded-xl">
                 <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
               </div>
               <h1 className="font-black text-slate-900 text-xs uppercase italic tracking-tight">MONTANA <span className="text-blue-600">AI</span></h1>
             </div>
             <div className="flex gap-2">
               <button onClick={handleStartDrawing} className={`p-3 rounded-xl shadow-lg border border-white/10 ${isDrawingMode ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white'}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
               </button>
               <button onClick={() => setViewMode('unset')} className="p-3 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16m-7 6h7" /></svg>
               </button>
             </div>
          </div>
        </div>
      )}

      {isDrawingMode && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[2000] flex gap-3 animate-in fade-in slide-in-from-top-4 duration-500 w-[95%] max-w-lg">
          <div className="glass px-6 py-5 rounded-[2.5rem] border-2 border-blue-500 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded-full bg-blue-500 animate-ping" />
              <span className="text-[11px] font-black text-slate-900 uppercase tracking-widest block">Seleksi Area Aktif</span>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button onClick={handleFinishDrawing} className="flex-1 sm:flex-none bg-blue-600 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase">Selesai</button>
              <button onClick={handleCancelDrawing} className="flex-1 sm:flex-none bg-slate-200 text-slate-700 px-6 py-3 rounded-2xl text-[10px] font-black uppercase">Batal</button>
            </div>
          </div>
        </div>
      )}

      {selectedTrees && <SelectionStats data={selectedTrees} onClose={() => setSelectedTrees(null)} />}

      <SpeciesLegend 
        data={data} 
        isVisible={viewMode === 'pc' && !isDrawingMode} 
        activeFilter={activeSpeciesFilter}
        onToggleFilter={(s) => setActiveSpeciesFilter(activeSpeciesFilter === s ? null : s)}
      />

      {activeTreeDetail && !selectedTrees && !isDrawingMode && (
        <LastPointNotification 
          tree={activeTreeDetail} 
          onClose={() => setActiveTreeDetail(null)} 
          onFocus={handleFocusTree} 
          onDeleteRequest={handleOpenDeletePanel}
        />
      )}

      {!isDrawingMode && !selectedTrees && (
        <Sidebar 
          data={data} 
          onSearch={(q) => {
            const f = data.filter(d => String(d["No Pohon"]).toLowerCase().includes(q.toLowerCase()) || d.Tanaman.toLowerCase().includes(q.toLowerCase()));
            setFilteredData(f);
            renderMarkers(f);
          }} 
          aiInsight={aiInsight} 
          isAiLoading={isAiLoading}
          onToggleBoundary={() => setShowBoundary(!showBoundary)}
          showBoundary={showBoundary}
        />
      )}

      <LiveFeed 
        data={data} 
        isVisible={isLiveFeedVisible && !isDrawingMode && !selectedTrees}
        onClose={() => setIsLiveFeedVisible(false)}
        onSelectItem={handleFocusTree} 
      />

      {viewMode === 'mobile' && (
        <div className="fixed bottom-6 left-6 right-6 z-[3000]">
          <div className="glass px-2 py-2 rounded-[2.5rem] flex items-center justify-around shadow-2xl border-white/50 bg-white/90">
            <button onClick={() => setIsDashboardOpen(true)} className="flex flex-col items-center gap-1 p-3 text-emerald-600 active:scale-90 transition-all">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
               <span className="text-[7px] font-black uppercase">Analisis</span>
            </button>
            <button onClick={() => setIsHeightAnalysisOpen(true)} className="flex flex-col items-center gap-1 p-3 text-blue-600 active:scale-90 transition-all">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
               <span className="text-[7px] font-black uppercase">Tinggi</span>
            </button>
            <button onClick={() => setIsGalleryOpen(true)} className="flex flex-col items-center gap-1 p-3 text-slate-900 active:scale-90 transition-all">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
               <span className="text-[7px] font-black uppercase">Galeri</span>
            </button>
          </div>
        </div>
      )}

      <Gallery isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} data={data} onSelectTree={(t) => { handleFocusTree(t); setIsGalleryOpen(false); }} />
      <AnalyticsDashboard isOpen={isDashboardOpen} onClose={() => setIsDashboardOpen(false)} data={data} />
      <HeightAnalysis isOpen={isHeightAnalysisOpen} onClose={() => setIsHeightAnalysisOpen(false)} data={data} />
      <EditPanel 
        isOpen={isEditOpen} 
        onClose={() => setIsEditOpen(false)} 
        onDelete={handleDelete} 
        initialPohonId={pohonIdToEdit} 
      />
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);

// Register Service Worker untuk caching tiles
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').then(() => {
    console.log('Service Worker registered for tile caching');
  }).catch((err) => {
    console.warn('Service Worker registration failed:', err);
  });
}

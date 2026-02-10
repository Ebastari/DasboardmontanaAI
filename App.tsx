
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import L from 'leaflet';
import Sidebar from './components/Sidebar';
import Gallery from './components/Gallery';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import { TreeData, HEALTH_COLORS, HealthStatus, getImageUrl } from './types';
import { getAIInsights } from './services/geminiService';
import './styles.css';

const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwOOrMqBcQxlbhtTR_YwlwYsoSNCRB7MerXhgqB7C7ECspezjLnYyIr7BtVBF56wmBUdA/exec';

// Tile layer options - choose the most lightweight one
const TILE_LAYERS = {
  // OpenStreetMap - very lightweight and fast
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors',
      tileSize: 256,
      zoomOffset: 0
    }
  },
  // Satellite - USGS Imagery
  satellite: {
    name: 'Satelit',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 19,
      attribution: '© Esri, DigitalGlobe, Earthstar Geographics',
      tileSize: 256,
      zoomOffset: 0
    }
  },
  // CartoDB Positron - clean and lightweight backup
  cartodb: {
    name: 'Peta Terang',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    options: {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors, © CARTO',
      tileSize: 256
    }
  }
};

// Choose lightweight tile layer (OpenStreetMap) for better performance
const DEFAULT_TILE_LAYER = 'osm';

/** 
 * Data GeoJSON hasil konversi KMZ yang Anda berikan.
 * Untuk memperbarui ini di masa depan: Konversi KMZ ke GeoJSON (geojson.io) lalu ganti isi array features.
 */
const BOUNDARY_DATA: any = {
  "type": "FeatureCollection",
  "name": "rencana_to_kmz",
  "features": [
    { "type": "Feature", "properties": { "Name": "Realisasi Perapian", "Luas": "14.38", "To_due_dat": "15 Februari 2026", "Status": "REALISASI" }, "geometry": { "type": "Polygon", "coordinates": [ [ [ 115.1983736, -2.9775644 ], [ 115.1986137, -2.9777841 ], [ 115.1985908, -2.9778415 ], [ 115.1986193, -2.9778856 ], [ 115.1986344, -2.9779334 ], [ 115.198642, -2.9779756 ], [ 115.1986533, -2.9780234 ], [ 115.1986856, -2.9780656 ], [ 115.1986951, -2.9780905 ], [ 115.1987502, -2.9781633 ], [ 115.1988129, -2.9782247 ], [ 115.1988546, -2.9783051 ], [ 115.1988926, -2.978353 ], [ 115.1988705, -2.9790922 ], [ 115.1987568, -2.979476 ], [ 115.1985637, -2.9797126 ], [ 115.1984173, -2.9797626 ], [ 115.198246, -2.9797049 ], [ 115.1981283, -2.979676 ], [ 115.1980853, -2.9797764 ], [ 115.1980815, -2.9799056 ], [ 115.1980871, -2.979977 ], [ 115.1981298, -2.9800632 ], [ 115.1981618, -2.9801027 ], [ 115.198251, -2.9801244 ], [ 115.1983473, -2.9802071 ], [ 115.1983934, -2.9803758 ], [ 115.1983789, -2.9804978 ], [ 115.1983788, -2.980584 ], [ 115.1984143, -2.9806881 ], [ 115.198507, -2.9807636 ], [ 115.1986175, -2.980893 ], [ 115.1986922, -2.9810367 ], [ 115.1987393, -2.9812332 ], [ 115.1990225, -2.9811743 ], [ 115.1991703, -2.9812664 ], [ 115.1993241, -2.9811254 ], [ 115.1993506, -2.9809727 ], [ 115.1994935, -2.981022 ], [ 115.1996772, -2.9810855 ], [ 115.1998713, -2.981162 ], [ 115.2000265, -2.9811744 ], [ 115.2001838, -2.9811935 ], [ 115.200283, -2.9812075 ], [ 115.2003697, -2.9812361 ], [ 115.2003586, -2.9811184 ], [ 115.2003531, -2.9810609 ], [ 115.2004502, -2.9810125 ], [ 115.2005052, -2.9810343 ], [ 115.200594, -2.9810364 ], [ 115.2006896, -2.9810522 ], [ 115.2009121, -2.9809813 ], [ 115.2013816, -2.9806797 ], [ 115.2019106, -2.9805948 ], [ 115.202275, -2.9803078 ], [ 115.2023748, -2.9799437 ], [ 115.2024511, -2.9794486 ], [ 115.202345, -2.9789596 ], [ 115.2023016, -2.9788503 ], [ 115.2022556, -2.9786862 ], [ 115.2021773, -2.9785568 ], [ 115.2021699, -2.9784871 ], [ 115.2022276, -2.9783148 ], [ 115.2021138, -2.9781627 ], [ 115.2020941, -2.9779751 ], [ 115.2019967, -2.9777833 ], [ 115.2018812, -2.9778283 ], [ 115.2018383, -2.977845 ], [ 115.2017528, -2.9778535 ], [ 115.2016872, -2.97786 ], [ 115.2016367, -2.977865 ], [ 115.2015433, -2.9778367 ], [ 115.201445, -2.9778583 ], [ 115.201295, -2.9778433 ], [ 115.20091, -2.9778117 ], [ 115.2008535, -2.9777974 ], [ 115.2007717, -2.9777767 ], [ 115.2006083, -2.9777683 ], [ 115.2003583, -2.9777633 ], [ 115.2003355, -2.9777686 ], [ 115.2002567, -2.9777867 ], [ 115.20018, -2.97781 ], [ 115.2000267, -2.977845 ], [ 115.199954, -2.9778528 ], [ 115.19984, -2.977865 ], [ 115.199695, -2.9778483 ], [ 115.1995367, -2.9777983 ], [ 115.19944, -2.97776 ], [ 115.199345, -2.9777583 ], [ 115.1992574, -2.9777864 ], [ 115.19921, -2.9778017 ], [ 115.1991333, -2.977835 ], [ 115.1990546, -2.9778302 ], [ 115.1990517, -2.97783 ], [ 115.199029, -2.9778348 ], [ 115.198965, -2.9778483 ], [ 115.1989296, -2.9778413 ], [ 115.1988973, -2.9778348 ], [ 115.1988467, -2.9777017 ], [ 115.19881, -2.9776283 ], [ 115.1988164, -2.9775908 ], [ 115.19882, -2.97757 ], [ 115.1983736, -2.9775644 ] ] ] } },
    { "type": "Feature", "properties": { "Name": "Realisasi Perapian", "Luas": "11.02", "To_due_dat": "28 Februari 2026", "Status": "REALISASI" }, "geometry": { "type": "Polygon", "coordinates": [ [ [ 115.1981602, -2.9848667 ], [ 115.1981019, -2.984955 ], [ 115.1979386, -2.9851717 ], [ 115.1979202, -2.9852234 ], [ 115.1979269, -2.9852667 ], [ 115.1979183, -2.9853023 ], [ 115.1979169, -2.9853367 ], [ 115.1979369, -2.9853717 ], [ 115.1979419, -2.985395 ], [ 115.1979902, -2.9854317 ], [ 115.1980019, -2.98551 ], [ 115.1983095, -2.9856841 ], [ 115.1984236, -2.9858063 ], [ 115.1985092, -2.9858064 ], [ 115.1985878, -2.9857994 ], [ 115.1987735, -2.985771 ], [ 115.1989092, -2.9857066 ], [ 115.1990949, -2.9856567 ], [ 115.1991519, -2.9857501 ], [ 115.1992376, -2.9857502 ], [ 115.1992805, -2.9856857 ], [ 115.1993807, -2.9855495 ], [ 115.1994308, -2.9854706 ], [ 115.1995238, -2.9853272 ], [ 115.1995883, -2.9851838 ], [ 115.1996456, -2.9850475 ], [ 115.1997316, -2.9848825 ], [ 115.1997818, -2.9847462 ], [ 115.1997588, -2.9846534 ], [ 115.1996972, -2.9844858 ], [ 115.1996451, -2.9843326 ], [ 115.1995851, -2.9842085 ], [ 115.199555, -2.9841363 ], [ 115.1995075, -2.984074 ], [ 115.1995077, -2.9839783 ], [ 115.1994983, -2.9839161 ], [ 115.1995839, -2.9839401 ], [ 115.1994843, -2.9837534 ], [ 115.199651, -2.9836771 ], [ 115.1997939, -2.9836055 ], [ 115.19987, -2.9835961 ], [ 115.1999319, -2.9835962 ], [ 115.1999749, -2.9835006 ], [ 115.2000131, -2.9834336 ], [ 115.2000987, -2.9834529 ], [ 115.2002509, -2.9835345 ], [ 115.2004364, -2.983597 ], [ 115.2004753, -2.9835606 ], [ 115.2004612, -2.9833476 ], [ 115.200541, -2.9830069 ], [ 115.2004015, -2.9827809 ], [ 115.2002314, -2.9826392 ], [ 115.2000336, -2.9825431 ], [ 115.1999137, -2.982533 ], [ 115.1997768, -2.9825343 ], [ 115.1996013, -2.982449 ], [ 115.1994778, -2.982334 ], [ 115.1993637, -2.9822381 ], [ 115.1992925, -2.9821423 ], [ 115.1992117, -2.9820464 ], [ 115.1991018, -2.981926 ], [ 115.1990495, -2.9818774 ], [ 115.1989599, -2.9817924 ], [ 115.1989124, -2.9817206 ], [ 115.1988506, -2.981663 ], [ 115.1988247, -2.9814977 ], [ 115.1987767, -2.9814979 ], [ 115.1987589, -2.981555 ], [ 115.1987526, -2.9816633 ], [ 115.1987453, -2.9816834 ], [ 115.19875, -2.9817315 ], [ 115.1987607, -2.9818404 ], [ 115.1983702, -2.9820025 ], [ 115.1980856, -2.9821392 ], [ 115.1978938, -2.9822314 ], [ 115.1977319, -2.9823173 ], [ 115.1974741, -2.9827571 ], [ 115.1973977, -2.9829292 ], [ 115.1971118, -2.9831393 ], [ 115.1968544, -2.9831967 ], [ 115.1967578, -2.9834788 ], [ 115.1968049, -2.9837947 ], [ 115.1965873, -2.9843641 ], [ 115.1966669, -2.9843617 ], [ 115.1967036, -2.9843784 ], [ 115.1967236, -2.9843834 ], [ 115.1968102, -2.984415 ], [ 115.1968602, -2.9844417 ], [ 115.1968869, -2.984455 ], [ 115.1969269, -2.9844684 ], [ 115.1969536, -2.98447 ], [ 115.1969719, -2.9844784 ], [ 115.1970202, -2.98448 ], [ 115.1970386, -2.9844884 ], [ 115.1970586, -2.984505 ], [ 115.1970686, -2.98451 ], [ 115.1971719, -2.9845234 ], [ 115.197215, -2.9845359 ], [ 115.1972686, -2.9845384 ], [ 115.1972952, -2.9845367 ], [ 115.1973602, -2.984535 ], [ 115.1973819, -2.9845317 ], [ 115.1974119, -2.9845467 ], [ 115.1974336, -2.984555 ], [ 115.1974586, -2.9845817 ], [ 115.1974736, -2.9845984 ], [ 115.1976969, -2.9846484 ], [ 115.1976996, -2.9846549 ], [ 115.1977161, -2.9846537 ], [ 115.1977202, -2.9846567 ], [ 115.1977313, -2.9846628 ], [ 115.1977686, -2.9846834 ], [ 115.1977886, -2.9846967 ], [ 115.1977969, -2.9847334 ], [ 115.1978102, -2.9847484 ], [ 115.1978386, -2.9847634 ], [ 115.1978569, -2.9847717 ], [ 115.1978886, -2.9847534 ], [ 115.1979152, -2.98474 ], [ 115.1979369, -2.98474 ], [ 115.1979652, -2.9847534 ], [ 115.1979786, -2.9847367 ], [ 115.1980102, -2.9847267 ], [ 115.1980319, -2.9847167 ], [ 115.1980769, -2.9846734 ], [ 115.1981052, -2.9846217 ], [ 115.1981186, -2.9846017 ], [ 115.1981319, -2.9845834 ], [ 115.1981352, -2.9846084 ], [ 115.1981302, -2.9846267 ], [ 115.1981269, -2.98465 ], [ 115.1981269, -2.9846684 ], [ 115.1981302, -2.984695 ], [ 115.1981319, -2.984715 ], [ 115.1981419, -2.98475 ], [ 115.1981486, -2.9847717 ], [ 115.1981602, -2.984795 ], [ 115.1981636, -2.9848184 ], [ 115.1981586, -2.9848417 ], [ 115.1981602, -2.9848667 ] ] ] } },
    { "type": "Feature", "properties": { "Name": "Belum perapian", "Luas": "5.67", "To_due_dat": "15 Maret 2026", "Status": "RENCANA" }, "geometry": { "type": "Polygon", "coordinates": [ [ [ 115.2033724, -2.9830498 ], [ 115.2033798, -2.9830039 ], [ 115.2030115, -2.9818242 ], [ 115.2028886, -2.9812594 ], [ 115.2028938, -2.9809867 ], [ 115.2028849, -2.9806517 ], [ 115.202795, -2.980307 ], [ 115.2026671, -2.9799144 ], [ 115.2026202, -2.9796769 ], [ 115.2025655, -2.9796314 ], [ 115.2025275, -2.979593 ], [ 115.2024752, -2.9795905 ], [ 115.2024386, -2.9795297 ], [ 115.2023748, -2.9799437 ], [ 115.2023107, -2.9801776 ], [ 115.202275, -2.9803078 ], [ 115.202074, -2.9804661 ], [ 115.2019106, -2.9805948 ], [ 115.2013816, -2.9806797 ], [ 115.2009121, -2.9809813 ], [ 115.2007248, -2.981041 ], [ 115.2006896, -2.9810522 ], [ 115.200594, -2.9810364 ], [ 115.2005052, -2.9810343 ], [ 115.2004502, -2.9810125 ], [ 115.2003531, -2.9810609 ], [ 115.2003697, -2.9812361 ], [ 115.2004264, -2.9814802 ], [ 115.2004477, -2.9815521 ], [ 115.2005261, -2.9816096 ], [ 115.2006474, -2.9816672 ], [ 115.2007972, -2.9817177 ], [ 115.2010114, -2.9817396 ], [ 115.2012683, -2.9818118 ], [ 115.2014822, -2.9819485 ], [ 115.2015463, -2.9820635 ], [ 115.2016745, -2.9822431 ], [ 115.2018598, -2.9824444 ], [ 115.2019951, -2.9826456 ], [ 115.2022377, -2.9827752 ], [ 115.2027871, -2.9829555 ], [ 115.2033724, -2.9830498 ] ] ] } },
    { "type": "Feature", "properties": { "Name": "Belum perapian", "Luas": "5.03", "To_due_dat": "30 Maret 2026", "Status": "RENCANA" }, "geometry": { "type": "Polygon", "coordinates": [ [ [ 115.2022995, -2.9777204 ], [ 115.2025025, -2.9782212 ], [ 115.2026154, -2.978911 ], [ 115.2026844, -2.9795372 ], [ 115.2029922, -2.9804059 ], [ 115.203063, -2.9809944 ], [ 115.203025, -2.9813325 ], [ 115.2035261, -2.9831045 ], [ 115.2036089, -2.9831467 ], [ 115.2036829, -2.982683 ], [ 115.2037813, -2.9821404 ], [ 115.20386, -2.9813211 ], [ 115.2038152, -2.9805609 ], [ 115.2038186, -2.9801851 ], [ 115.2035656, -2.9786266 ], [ 115.2033533, -2.978048 ], [ 115.203289, -2.977882 ], [ 115.2028976, -2.9778408 ], [ 115.2026886, -2.9777873 ], [ 115.2022995, -2.9777204 ] ] ] } }
  ]
};

const App: React.FC = () => {
  const [rawData, setRawData] = useState<TreeData[]>([]);
  const [filteredData, setFilteredData] = useState<TreeData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [showBoundary, setShowBoundary] = useState(true);
  const [aiInsight, setAiInsight] = useState('');
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const [currentTileLayer, setCurrentTileLayer] = useState<keyof typeof TILE_LAYERS>(DEFAULT_TILE_LAYER);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pulseLayerRef = useRef<L.LayerGroup | null>(null);
  const boundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const latestFive = useMemo(() => [...rawData].slice(-5).reverse(), [rawData]);

  const initMap = useCallback(() => {
    if (mapRef.current) return;
    const map = L.map('map', { 
      zoomControl: false, 
      attributionControl: false, 
      preferCanvas: true,
      fadeAnimation: false,
      markerZoomAnimation: false,
      zoomAnimation: false
    }).setView([-2.979129, 115.199507], 15);
    
    const layerConfig = TILE_LAYERS[currentTileLayer];
    tileLayerRef.current = L.tileLayer(layerConfig.url, layerConfig.options).addTo(map);
    
    markersLayerRef.current = L.layerGroup().addTo(map);
    pulseLayerRef.current = L.layerGroup().addTo(map);
    
    // Boundary styling logic - optimized for performance
    boundaryLayerRef.current = L.geoJSON(BOUNDARY_DATA, {
      style: (feature) => ({
        color: feature?.properties?.Status === 'REALISASI' ? '#10b981' : '#f43f5e',
        weight: 2, // Reduced from 3 for lighter rendering
        fillOpacity: 0.03, // Reduced from 0.05 for lighter rendering
        dashArray: feature?.properties?.Status === 'REALISASI' ? '0' : '8, 8',
        lineCap: 'round'
      }),
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        const isOnMobile = windowWidth < 768;
        layer.bindPopup(`
          <div class="p-3 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl shadow-2xl ${isOnMobile ? 'min-w-[160px]' : 'min-w-[180px]'} border border-slate-200\">
            <h4 class="font-black text-slate-900 text-xs uppercase tracking-wider\">${p.Name}</h4>
            <div class="mt-3 space-y-2\">
              <div class="flex justify-between items-center text-[9px]\">
                <span class="font-bold text-slate-500\">LUAS</span>
                <span class="font-black text-slate-900\">${p.Luas} Ha</span>
              </div>
              <div class="flex justify-between items-center text-[9px]\">
                <span class="font-bold text-slate-500\">TENGGAT</span>
                <span class="font-black text-slate-900\">${p.To_due_dat}</span>
              </div>
              <div class="w-full h-px bg-slate-300 my-2\"></div>
              <div class="text-[9px] font-bold text-center px-2 py-1 bg-${p.Status === 'REALISASI' ? 'emerald' : 'rose'}-100 rounded text-${p.Status === 'REALISASI' ? 'emerald' : 'rose'}-700\">
                ${p.Status}
              </div>
            </div>
          </div>
        `, { 
          className: 'custom-popup-mobile',
          maxWidth: isOnMobile ? 180 : 200,
          minWidth: isOnMobile ? 160 : 180
        });
      }
    }).addTo(map);

    mapRef.current = map;
    L.control.zoom({ position: 'bottomright' }).addTo(map);
  }, [currentTileLayer]);

  useEffect(() => {
    if (!mapRef.current || !boundaryLayerRef.current) return;
    if (showBoundary) boundaryLayerRef.current.addTo(mapRef.current);
    else boundaryLayerRef.current.remove();
  }, [showBoundary]);

  // Change tile layer when user selects different one
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return;
    
    const layerConfig = TILE_LAYERS[currentTileLayer];
    const newLayer = L.tileLayer(layerConfig.url, layerConfig.options);
    
    // Remove old layer and add new one
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    newLayer.addTo(mapRef.current);
    tileLayerRef.current = newLayer;
  }, [currentTileLayer]);

  // Throttle function to limit render frequency
  const throttle = (func: Function, limit: number) => {
    let inThrottle: boolean;
    return function(...args: any[]) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    }
  };

  const renderMarkers = useCallback(throttle((data: TreeData[]) => {
    if (!markersLayerRef.current || !mapRef.current || !pulseLayerRef.current) return;
    markersLayerRef.current.clearLayers();
    pulseLayerRef.current.clearLayers();
    
    const bounds = L.latLngBounds([]);
    
    // Add GeoJSON bounds to initial fit
    if (boundaryLayerRef.current) {
      bounds.extend(boundaryLayerRef.current.getBounds());
    }

    // Optimize marker rendering by limiting number of markers at lower zoom levels
    const currentZoom = mapRef.current.getZoom() || 15;
    const maxMarkers = currentZoom >= 18 ? Infinity : currentZoom >= 16 ? 200 : 100;
    const dataToRender = currentZoom >= 15 ? data.slice(0, maxMarkers) : [];

    dataToRender.forEach((item, index) => {
      const xNum = typeof item.X === 'string' ? parseFloat(item.X.replace(',', '.')) : item.X;
      const yNum = typeof item.Y === 'string' ? parseFloat(item.Y.replace(',', '.')) : item.Y;

      if (xNum && yNum && !isNaN(xNum) && !isNaN(yNum)) {
        const color = HEALTH_COLORS[item.Kesehatan] || '#3b82f6';
        const marker = L.circleMarker([xNum, yNum], { 
          radius: currentZoom >= 18 ? 6 : currentZoom >= 16 ? 4 : 3, 
          fillColor: color, 
          color: 'white', 
          weight: 1, 
          fillOpacity: currentZoom >= 18 ? 0.8 : 0.6
        });
        
        bounds.extend([xNum, yNum]);
        markersLayerRef.current?.addLayer(marker);

        if (index === dataToRender.length - 1) {
          const pulseIcon = L.divIcon({ 
            className: 'pulse-marker', 
            iconSize: currentZoom >= 18 ? [24, 24] : [16, 16], 
            iconAnchor: currentZoom >= 18 ? [12, 12] : [8, 8] 
          });
          L.marker([xNum, yNum], { icon: pulseIcon }).addTo(pulseLayerRef.current!);
        }
      }
    });

    // Only fit bounds when there's significant data change to avoid unnecessary panning
    const shouldFitBounds = data.length > 0 && mapRef.current.getZoom() < 15;
    if (shouldFitBounds) {
      mapRef.current.fitBounds(bounds.pad(0.1));
    }
  }, 300), []);

  const fetchData = async () => {
    setIsLoading(true);
    const startTime = performance.now();
    try {
      const response = await fetch(APPS_SCRIPT_URL);
      const data: TreeData[] = await response.json();
      if (Array.isArray(data)) {
        setRawData(data);
        setFilteredData(data);
        renderMarkers(data);
        setIsAiLoading(true);
        getAIInsights(data).then(res => { setAiInsight(res); setIsAiLoading(false); });
        
        // Performance monitoring
        const loadTime = performance.now() - startTime;
        console.log(`Data loaded in ${loadTime.toFixed(2)}ms`);
        console.log(`Markers to render: ${data.length}`);
      }
    } catch (err) { console.error(err); }
    setIsLoading(false);
  };

  useEffect(() => { initMap(); fetchData(); }, [initMap]);

  // Handle window resize for responsive design
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 768;

  return (
    <div className="relative h-screen w-screen bg-slate-950 overflow-hidden flex flex-col font-sans" onClick={() => isMobile && isMobileMenuOpen && setIsMobileMenuOpen(false)}>
      <div id="map" className="flex-1 z-0 contrast-[1.1] saturate-[1.1]" onClick={(e) => e.stopPropagation()} />

      {/* Header - Responsive */}
      <div className="fixed top-0 md:top-6 left-0 md:left-1/2 md:-translate-x-1/2 z-[1000] w-full md:w-[95%] md:max-w-5xl">
        {/* Desktop Header */}
        <div className="hidden md:flex gap-4 items-start">
          <div className="glass p-4 rounded-[2.5rem] flex items-center justify-between shadow-2xl border-white/50 w-full">
            <div className="flex items-center gap-4 flex-1">
              <div className="bg-blue-600 p-3 rounded-2xl shadow-xl">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </div>
              <div>
                <h1 className="font-black text-slate-900 text-lg uppercase italic leading-none">MONTANA <span className="text-blue-600">MISSION CONTROL</span></h1>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1">Satellite Boundary & Inventory Monitoring</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Tile Layer Switcher */}
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/20">
                <button
                  onClick={() => setCurrentTileLayer('osm')}
                  className={`px-2 py-1 text-xs font-bold rounded transition-all ${
                    currentTileLayer === 'osm' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-slate-600 hover:bg-white/20'
                  }`}
                >
                  Peta
                </button>
                <button
                  onClick={() => setCurrentTileLayer('satellite')}
                  className={`px-2 py-1 text-xs font-bold rounded transition-all ${
                    currentTileLayer === 'satellite' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-slate-600 hover:bg-white/20'
                  }`}
                >
                  Satelit
                </button>
              </div>

              <button onClick={() => setIsDashboardOpen(true)} className="bg-emerald-600 text-white flex items-center gap-2 px-5 py-3.5 rounded-2xl shadow-xl hover:bg-emerald-500 transition-all text-[10px] font-black uppercase tracking-wider">
                 Analisis
              </button>
              <button onClick={() => setIsGalleryOpen(true)} className="bg-slate-900 text-white flex items-center gap-2 px-5 py-3.5 rounded-2xl shadow-xl hover:bg-slate-800 transition-all text-[10px] font-black uppercase tracking-wider">
                 Galeri
              </button>
              <button onClick={fetchData} className="bg-white p-3.5 rounded-2xl shadow-xl border border-slate-200 active:rotate-180 transition-all">
                <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Header - Minimal */}
        <div className="md:hidden flex items-center justify-between p-3 bg-slate-950/50 backdrop-blur-md border-b border-white/10">
          <h1 className="font-black text-slate-200 text-sm">🌿 MONTANA</h1>
          <div className="flex gap-2">
            <button onClick={fetchData} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all">
              <svg className={`w-4 h-4 text-white ${isLoading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-all">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar - Only render on desktop */}
      {!isMobile && (
        <Sidebar 
          data={filteredData} 
          onSearch={(q) => {
            const f = rawData.filter(d => String(d["No Pohon"]).toLowerCase().includes(q.toLowerCase()) || d.Tanaman.toLowerCase().includes(q.toLowerCase()));
            setFilteredData(f);
            renderMarkers(f);
          }} 
          aiInsight={aiInsight} 
          isAiLoading={isAiLoading}
          onToggleBoundary={() => setShowBoundary(!showBoundary)}
          showBoundary={showBoundary}
        />
      )}
      
      {/* YouTube Style Live Activity - Only render on desktop */}
      {windowWidth >= 1024 && (
        <div className="fixed bottom-8 right-16 z-[2000] w-72 pointer-events-none space-y-3">
          <div className="flex items-center gap-2 mb-4 bg-red-600/90 text-white px-3 py-1.5 rounded-full w-fit shadow-xl animate-pulse ml-auto backdrop-blur-md">
            <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
            <span className="text-[9px] font-black uppercase tracking-[0.2em]">Live Tracking</span>
          </div>
          <div className="space-y-2 flex flex-col items-end">
            {latestFive.map((tree, idx) => (
              <div key={`${tree["No Pohon"]}-${idx}`} className="live-notification-item glass border-l-4 border-blue-500 p-3 rounded-2xl shadow-lg w-full pointer-events-auto flex items-center gap-3" style={{ animationDelay: `${idx * 0.1}s`, opacity: 1 - (idx * 0.15) }}>
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                </div>
                <div className="overflow-hidden">
                  <p className="text-[8px] font-black text-blue-600 uppercase leading-none truncate">{tree.Pengawas}</p>
                  <p className="text-[10px] font-bold text-slate-900 truncate mt-1">Input Baru: #{tree["No Pohon"]}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Menu Modal - Clean & Minimal */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[1005] flex flex-col">
          {/* Overlay */}
          <div 
            className="flex-1 bg-black/30 backdrop-blur-sm" 
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          {/* Menu */}
          <div className="bg-slate-900 border-t border-white/10 p-4 space-y-3 animate-in slide-in-from-bottom">
            {/* Tile Layer Toggle */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setCurrentTileLayer('osm');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${
                  currentTileLayer === 'osm'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                🗺️ Peta
              </button>
              <button
                onClick={() => {
                  setCurrentTileLayer('satellite');
                  setIsMobileMenuOpen(false);
                }}
                className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${
                  currentTileLayer === 'satellite'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                🛰️ Satelit
              </button>
            </div>

            {/* Main Buttons */}
            <button 
              onClick={() => {
                setIsGalleryOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2"
            >
              📸 Lihat Foto
            </button>
            <button 
              onClick={() => {
                setIsDashboardOpen(true);
                setIsMobileMenuOpen(false);
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2"
            >
              📊 Analisis
            </button>
          </div>
        </div>
      )}

      <Gallery isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} data={filteredData} onSelectTree={(t) => {
        setIsGalleryOpen(false);
        if (mapRef.current) mapRef.current.setView([parseFloat(String(t.X).replace(',','.')), parseFloat(String(t.Y).replace(',','.'))], 19);
      }} treeImageUrlExtractor={(t) => getImageUrl(t, 'small')} getImageUrl={url=>url} />

      <AnalyticsDashboard isOpen={isDashboardOpen} onClose={() => setIsDashboardOpen(false)} data={filteredData} />
    </div>
  );
};

export default App;

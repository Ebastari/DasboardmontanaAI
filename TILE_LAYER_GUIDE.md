# Fitur Tile Layer & Caching

## Feature Baru yang Ditambahkan

### 1. Pilihan Layer Peta (Desktop)
User dapat memilih antara 3 jenis tile layer di header desktop:
- **Peta** - OpenStreetMap (ringan, detail jalan)
- **Satelit** - USGS/Esri Satellite (citra satelit real-time)

### 2. Pilihan Layer Peta (Mobile)
Di layar mobile, tombol pertama di bawah berfungsi toggle antara:
- 🗺️ **Peta** → klik untuk ubah ke Satelit
- 🛰️ **Satelit** → klik untuk ubah ke Peta

### 3. Offline Tile Caching
Service Worker otomatis cache tiles yang sudah diakses:

```
Flow: User navigasi peta
  ↓
Browser request tile dari server
  ↓
Service Worker intercept request
  ↓
Cek apakah tile ada di cache?
  ├─ YA → Return dari cache (instant)
  └─ TIDAK → Fetch dari server → Simpan ke cache → Return
  
Benefit:
✅ Tile yang sama tidak perlu download berulang
✅ Bekerja offline untuk tile yang sudah di-cache
✅ Loading lebih cepat
✅ Hemat bandwidth
```

## Implementasi Teknis

### Service Worker (`public/service-worker.js`)
- Caches semua tile requests dari OpenStreetMap dan Esri
- Menggunakan cache prioritas: cek cache dulu, jika tidak ada fetch dari network
- Automatic cleanup untuk error responses

### Registrasi di React (`index.tsx`)
```typescript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
}
```

### State Management (`App.tsx`)
```typescript
const [currentTileLayer, setCurrentTileLayer] = useState<keyof typeof TILE_LAYERS>('osm');
const tileLayerRef = useRef<L.TileLayer | null>(null);
```

## Konfigurasi TileLayer

```typescript
const TILE_LAYERS = {
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    // Ringan, cocok untuk area luas
  },
  satellite: {
    name: 'Satelit',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    // Detail tinggi, cocok untuk close-up
  }
}
```

## Penggunaan

### Desktop
1. Klik tombol **Peta** atau **Satelit** di header
2. Peta akan switch instantly dari cache atau fetch baru

### Mobile
1. Klik tombol pertama di bawah layar (toggle 🗺️↔️🛰️)
2. Layer akan berubah dan cached untuk penggunaan offline

## Tips Performa

1. **Zoom In Sebelum Navigate**
   - Download tile dengan zoom level tinggi (detail lebih sedikit)
   - Lebih cepat untuk dipilih area fokus

2. **Pre-cache Area Penting**
   - Navigasi di area kerja Anda sekali
   - Tile akan ter-cache otomatis untuk session berikutnya

3. **Storage Limit**
   - Browser biasanya limit cache 50-100MB
   - Tile image kecil (~20KB per tile)
   - Bisa cache ribuan tiles

4. **Cleanup Cache**
   - Service Worker akan manage cache otomatis
   - Dev tools → Aplikasi → Storage → Clear untuk reset manual

## Browser Support

✅ Chrome/Edge 40+
✅ Firefox 44+
✅ Safari 11.1+
✅ Opera 27+

## Troubleshooting

**Peta tidak muncul?**
- Clear cache: DevTools → Aplikasi → Service Workers → Unregister
- Refresh halaman

**Service Worker tidak teregister?**
- Check Console untuk error message
- Pastikan `public/service-worker.js` exist
- HTTPS atau localhost saja (tidak HTTP)

**Cache tidak bekerja?**
- Check DevTools → Aplikasi → Cache Storage
- Harus online minimal sekali untuk cache awal

---

Created: Feb 10, 2026
Updated: Service Worker tile caching system

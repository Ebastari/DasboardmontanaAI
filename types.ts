
export interface TreeData {
  "No Pohon": string | number;
  "Tanaman": string;
  "Kesehatan": 'Sehat' | 'Merana' | 'Mati';
  "Tinggi": number;
  "Pengawas": string;
  "Tanggal": string;
  "Link Drive": string;
  "X": string | number;
  "Y": string | number;
  carbon?: number;
  co2e?: number;
  vol?: number;
  isValidLocation?: boolean;
}

// Added HealthStatus enum and HEALTH_COLORS to fix export errors in components
export enum HealthStatus {
  HEALTHY = 'Sehat',
  SICK = 'Merana',
  DEAD = 'Mati'
}

export const HEALTH_COLORS: Record<string, string> = {
  'Sehat': '#10b981',
  'Merana': '#f59e0b',
  'Mati': '#ef4444'
};

export const SPECIES_PALETTE: Record<string, string> = {
  'Sengon': '#3b82f6',
  'Jati': '#8b5cf6',
  'Mahoni': '#10b981',
  'Trembesi': '#f59e0b',
  'Pulai': '#ec4899',
  'Lainnya': '#64748b'
};

export const getSpeciesColor = (name: string) => {
  if (SPECIES_PALETTE[name]) return SPECIES_PALETTE[name];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
  const color = "#" + "00000".substring(0, 6 - c.length) + c;
  return color;
};

export const getImageUrl = (item: TreeData, size: 'small' | 'large' = 'large') => {
  const source = String(item["Link Drive"] || "").trim();
  
  // Return default image if no valid source
  if (!source || source.includes("File tidak ditemukan") || source === "") {
    return 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=400';
  }
  
  // Try multiple patterns to extract Google Drive file ID
  let fileId: string | null = null;
  
  // Pattern 1: /d/{fileId}/view or /d/{fileId}
  const pattern1 = source.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (pattern1) fileId = pattern1[1];
  
  // Pattern 2: id={fileId} or ?id={fileId}
  if (!fileId) {
    const pattern2 = source.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (pattern2) fileId = pattern2[1];
  }
  
  // Pattern 3: open?id={fileId}
  if (!fileId) {
    const pattern3 = source.match(/open\?id=([a-zA-Z0-9_-]+)/);
    if (pattern3) fileId = pattern3[1];
  }
  
  // Pattern 4: uc?id={fileId} or uc?export=download&id={fileId}
  if (!fileId) {
    const pattern4 = source.match(/uc\?.*id=([a-zA-Z0-9_-]+)/);
    if (pattern4) fileId = pattern4[1];
  }
  
  // Pattern 5: drive.google.com/file/d/{fileId}
  if (!fileId) {
    const pattern5 = source.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (pattern5) fileId = pattern5[1];
  }
  
  if (fileId) {
    const width = size === 'small' ? '400' : '1000';
    // Use lh3.googleusercontent.com for more reliable image loading
    return `https://lh3.googleusercontent.com/d/${fileId}=w${width}`;
  }
  
  // If no file ID found, return default
  return 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=400';
};

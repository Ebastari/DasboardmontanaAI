
import React from 'react';
import { TreeData, getSpeciesColor } from './types';

interface GalleryProps {
  isOpen: boolean;
  onClose: () => void;
  data: TreeData[];
  onSelectTree: (tree: TreeData) => void;
}

const getImageUrl = (item: TreeData) => {
  const source = String(item["Link Drive"] || "").trim();
  if (!source || source.includes("File tidak ditemukan")) return 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?w=400';
  const idMatch = source.match(/(?:id=|\/d\/|src=".*?id=)([^"&?/ ]+)/);
  return idMatch ? `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w600` : 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=400';
};

export const Gallery: React.FC<GalleryProps> = ({ isOpen, onClose, data, onSelectTree }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[5000] bg-slate-950/90 backdrop-blur-3xl flex flex-col p-6 animate-in fade-in zoom-in duration-300">
      <div className="flex justify-between items-center mb-8 max-w-7xl mx-auto w-full">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">Visual Archive</h2>
          <p className="text-blue-400 text-[10px] font-black mt-1 tracking-[0.3em] uppercase">Inventory Database: {data.length} Records</p>
        </div>
        <button onClick={onClose} className="bg-white/10 hover:bg-white/20 text-white p-4 rounded-3xl border border-white/20 transition-all">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {data.map((tree, idx) => (
            <div 
              key={idx} 
              onClick={() => onSelectTree(tree)}
              className="group relative aspect-[3/4] bg-slate-900 rounded-[2rem] overflow-hidden border border-white/5 cursor-pointer hover:border-blue-500/50 transition-all shadow-xl"
            >
              <img src={getImageUrl(tree)} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-500 group-hover:scale-110" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-[8px] font-black text-white px-2 py-0.5 rounded-full mb-1 inline-block" style={{ background: getSpeciesColor(tree.Tanaman) }}>
                  {tree.Tanaman}
                </span>
                <p className="text-white font-black text-xs uppercase truncate">#{tree["No Pohon"]}</p>
                <p className="text-slate-400 text-[8px] font-bold uppercase truncate">{tree.Pengawas}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

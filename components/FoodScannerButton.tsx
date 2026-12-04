'use client';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';

interface Props {
    onResult: (food: any) => void;
}

const compressImage = (
  file: File,
  maxDimension = 800,
  quality = 0.75
): Promise<File> => {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const targetWidth = Math.round(img.width * scale);
      const targetHeight = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Browser tidak mendukung Canvas'));
        return;
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Gagal mengompres gambar'));
            return;
          }
          const compressedFile = new File([blob], 'food-scan.jpg', {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File gambar tidak dapat dibaca'));
    };

    img.src = objectUrl;
  });
};

export default function FoodScannerButton({onResult}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [showHintModal, setShowHintModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [hintText, setHintText] = useState('');

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setHintText('');
    setShowHintModal(true);
  };

  const cancelScan = () => {
    setShowHintModal(false);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const processImage = async () => {
    if (!selectedFile) return;
    
    setShowHintModal(false);
    setIsScanning(true);
    const toastId = toast.loading('Menganalisis gambar...');

    try {
      const compressedFile = await compressImage(selectedFile, 512, 0.7);

      const formData = new FormData();
      formData.append('image', compressedFile);

      if (hintText.trim()) {
        formData.append('hint', hintText.trim());
      }

      const res = await api.post('tracker/scan/', formData);
      const d = res.data;

      onResult({
        product_name: d.product_name,
        brands: 'Hasil Scan AI',
        serving_size_grams: d.serving_size_grams,
        calories_per_100g: d.calories,
        protein_per_100g: Number(d.protein).toFixed(1),
        carbs_per_100g: Number(d.carbs).toFixed(1),
        fat_per_100g: Number(d.fat).toFixed(1),
        source: 'scan',
      });
      toast.success('Makanan terdeteksi!', { id: toastId });
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal memproses gambar.', { id: toastId });
    } finally {
      setIsScanning(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  return (
    <>
      <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleImageCapture} className="hidden" />
        
      <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isScanning} className="h-full flex items-center gap-3.5 sm:gap-4 bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 hover:border-indigo-600 hover:bg-slate-50 transition-colors group">
        <div className="p-3 bg-white text-indigo-600 rounded-xl shadow-sm group-hover:scale-110 transition-transform flex items-center justify-center shrink-0">
          {isScanning ? (
            <svg className="animate-spin w-6 h-6 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          )}
        </div>
        <div className="text-left">
          <h3 className="font-bold text-slate-800 group-hover:text-indigo-700 transition-colors">Scan Makanan</h3>
          <p className="text-sm text-slate-500 mt-0.5 group-hover:text-indigo-600 transition-colors">
            {isScanning ? 'Menganalisis...' : 'Unggah gambar'}
          </p>
        </div>
      </button>

      {showHintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Info Tambahan</h3>
            <p className="text-sm text-slate-500 mb-4">
              Tuliskan deskripsi singkat untuk membantu AI menganalisis gizi lebih akurat (opsional).
            </p>

            <textarea
              autoFocus
              className="w-full border-2 border-slate-200 rounded-xl p-3 focus:outline-none focus:border-indigo-500 text-slate-700 resize-none text-sm"
              rows={3}
              placeholder="Contoh: Nasi padang porsi sedang dengan rendang dan daun singkong"
              value={hintText}
              onChange={(e) => setHintText(e.target.value)}
            />

            <div className="flex gap-3 justify-end mt-5">
              <button type="button" onClick={cancelScan} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
                Batal
              </button>
              <button type="button" onClick={processImage} className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl transition-colors shadow-sm">
                Mulai Scan
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
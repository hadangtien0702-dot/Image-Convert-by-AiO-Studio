import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Image as ImageIcon, 
  FileCheck, 
  Download, 
  X, 
  RefreshCcw, 
  AlertCircle,
  Zap,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { convertToWebP } from './lib/converter';

interface FileStatus {
  id: string;
  file: File;
  status: 'pending' | 'converting' | 'completed' | 'error';
  progress: number;
  resultBlob?: Blob;
  error?: string;
}

export default function App() {
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFilesSelected = useCallback((selectedFiles: FileList | File[]) => {
    const newFiles = Array.from(selectedFiles).map(file => ({
      id: Math.random().toString(36).substring(7),
      file,
      status: 'pending' as const,
      progress: 0,
    }));
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const convertFile = async (id: string) => {
    const fileStatus = files.find(f => f.id === id);
    if (!fileStatus) return;

    setFiles(prev => prev.map(f => f.id === id ? { ...f, status: 'converting', progress: 30 } : f));

    try {
      const blob = await convertToWebP(fileStatus.file);
      setFiles(prev => prev.map(f => f.id === id ? { 
        ...f, 
        status: 'completed', 
        progress: 100, 
        resultBlob: blob 
      } : f));
      
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err: any) {
      setFiles(prev => prev.map(f => f.id === id ? { 
        ...f, 
        status: 'error', 
        error: err.message || 'Lỗi chuyển đổi' 
      } : f));
    }
  };

  const convertAll = () => {
    files.filter(f => f.status === 'pending' || f.status === 'error').forEach(f => convertFile(f.id));
  };

  const downloadFile = (fileStatus: FileStatus) => {
    if (!fileStatus.resultBlob) return;
    const url = URL.createObjectURL(fileStatus.resultBlob);
    const a = document.createElement('a');
    const name = fileStatus.file.name.replace(/\.[^/.]+$/, "") + ".webp";
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 sticky top-0 z-10 transition-shadow">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">A</div>
          <span className="text-xl font-semibold tracking-tight">AiO Studio</span>
        </div>
        <nav className="hidden md:flex gap-6 text-sm font-medium text-slate-500">
          <button className="text-indigo-600 border-b-2 border-indigo-600 py-5">Converter</button>
        </nav>
        <div className="flex items-center gap-4">
          <div className="h-8 w-[1px] bg-slate-200"></div>
          <span className="text-sm text-slate-500 font-mono">v1.2.0</span>
        </div>
      </header>

      {/* Global Progress Bar */}
      <AnimatePresence>
        {files.some(f => f.status === 'converting') && (
          <motion.div 
            initial={{ opacity: 0, scaleY: 0 }}
            animate={{ opacity: 1, scaleY: 1 }}
            exit={{ opacity: 0, scaleY: 0 }}
            className="fixed top-16 left-0 right-0 h-1 z-20 origin-top"
          >
            <div className="w-full h-full bg-slate-100">
              <motion.div 
                className="h-full bg-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.5)]"
                initial={{ width: 0 }}
                animate={{ 
                  width: `${(files.reduce((acc, f) => acc + f.progress, 0) / (files.length || 1))}%` 
                }}
                transition={{ type: "spring", stiffness: 50, damping: 20 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 p-4 md:p-10 max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Column: Dropzone and Queue */}
        <div className="md:col-span-8 flex flex-col gap-8">
          {/* Dropzone */}
          <motion.div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
            className={`
              relative border-2 border-dashed rounded-2xl h-56 transition-all cursor-pointer overflow-hidden
              flex flex-col items-center justify-center gap-4 text-center
              ${isDragging ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/20'}
            `}
          >
            <div className={`p-3 rounded-full ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
              <Upload size={24} />
            </div>
            <div>
              <p className="text-lg font-medium">Nhả file HEIC hoặc WebP vào đây</p>
              <p className="text-sm text-slate-400">hoặc nhấn để chọn từ máy tính</p>
            </div>
            <input 
              type="file" 
              multiple 
              accept=".heic,image/heic,image/jpeg,image/png" 
              className="hidden" 
              ref={fileInputRef}
              onChange={(e) => e.target.files && onFilesSelected(e.target.files)}
            />
          </motion.div>

          {/* Queue List */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="font-semibold flex items-center gap-2">
                Hàng chờ <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-mono">{files.length}</span>
              </h2>
              {files.length > 0 && (
                <button 
                  onClick={() => setFiles([])}
                  className="text-xs text-indigo-600 font-medium hover:underline"
                >
                  Xóa tất cả
                </button>
              )}
            </div>
            
            <div className="divide-y divide-slate-100 overflow-hidden">
              <AnimatePresence mode="popLayout">
                {files.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="px-6 py-12 text-center text-slate-400 italic text-sm"
                  >
                    Chưa có file nào được chọn
                  </motion.div>
                ) : (
                  files.map((f) => (
                    <motion.div
                      key={f.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className={`px-6 py-4 flex items-center justify-between gap-4 transition-colors ${f.status === 'converting' ? 'bg-slate-50/50' : 'bg-white'}`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                          {f.file.name.split('.').pop()?.toUpperCase() || 'IMG'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate max-w-[200px] md:max-w-md" title={f.file.name}>
                            {f.file.name}
                          </p>
                          {f.status === 'converting' ? (
                            <div className="w-32 h-1 bg-slate-200 rounded-full mt-2 overflow-hidden">
                              <motion.div 
                                className="bg-indigo-600 h-full" 
                                initial={{ width: 0 }}
                                animate={{ width: `${f.progress}%` }}
                              />
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 font-mono">{formatSize(f.file.size)}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        {f.status === 'completed' ? (
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-bold rounded uppercase">Xong</span>
                            <button 
                              onClick={() => downloadFile(f)}
                              className="text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Tải về WebP"
                            >
                              <Download size={18} />
                            </button>
                          </div>
                        ) : f.status === 'error' ? (
                          <span className="px-2 py-1 bg-rose-100 text-rose-700 text-[10px] font-bold rounded uppercase">Lỗi</span>
                        ) : f.status === 'converting' ? (
                          <span className="text-[10px] text-slate-400 font-bold uppercase animate-pulse">{f.progress}%</span>
                        ) : (
                          <button 
                            onClick={() => convertFile(f.id)}
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-50 transition-colors"
                          >
                            Xử lý
                          </button>
                        )}
                        <button 
                          onClick={() => removeFile(f.id)}
                          className="text-slate-300 hover:text-rose-400 transition-colors"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right Column: Settings and Stats */}
        <div className="md:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-6 shadow-sm">
            <h2 className="font-semibold text-lg">Cài đặt chuyển đổi</h2>
            
            <div className="space-y-6">
              <div className="space-y-3">
                <span className="text-sm text-slate-500 font-medium">Định dạng đầu ra</span>
                <div className="p-1 bg-slate-100 rounded-xl flex">
                  <button className="flex-1 py-2 text-sm font-medium bg-white rounded-lg shadow-sm">To WebP</button>
                  <button className="flex-1 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">To HEIC</button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-500 font-medium">Chất lượng ảnh</span>
                  <span className="text-sm font-bold text-indigo-600">80%</span>
                </div>
                <input 
                  type="range" 
                  defaultValue={80}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between">
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">Dung lượng nhỏ</span>
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">Chất lượng tốt</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 border border-slate-100 rounded-2xl bg-slate-50/30">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">Giữ Metadata</span>
                  <span className="text-[11px] text-slate-400">EXIF, GPS, Thông tin máy ảnh</span>
                </div>
                <div className="w-10 h-6 bg-indigo-600 rounded-full flex items-center px-1">
                  <div className="w-4 h-4 bg-white rounded-full ml-auto"></div>
                </div>
              </div>
            </div>

            <button 
              onClick={convertAll}
              disabled={files.length === 0 || !files.some(f => f.status === 'pending')}
              className={`
                w-full py-4 rounded-xl font-semibold transition-all shadow-lg
                ${files.some(f => f.status === 'pending') 
                  ? 'bg-indigo-600 text-white shadow-indigo-100 hover:bg-indigo-700 active:scale-[0.98]' 
                  : 'bg-slate-100 text-slate-400 shadow-none cursor-not-allowed'}
              `}
            >
              Bắt đầu chuyển đổi
            </button>
          </div>
        </div>
      </main>

    </div>
  );
}

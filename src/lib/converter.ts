export type TargetFormat = 'image/webp' | 'image/jpeg' | 'image/png';

export async function convertHeicToWebP(file: File): Promise<Blob> {
  try {
    const heic2any = (window as any).heic2any;
    if (!heic2any) {
      throw new Error('Thư viện HEIC chưa được tải. Hãy kiểm tra kết nối mạng.');
    }
    
    const result = await heic2any({
      blob: file,
      toType: 'image/webp',
      quality: 0.8,
    });

    return Array.isArray(result) ? result[0] : result;
  } catch (err: any) {
    console.error('HEIC conversion error:', err);
    throw new Error('Lỗi chuyển đổi HEIC: ' + (err.message || 'Không xác định'));
  }
}

export async function convertToWebP(file: File): Promise<Blob> {
  // check if it's heic
  const isHeic = file.name.toLowerCase().endsWith('.heic') || file.type === 'image/heic';
  
  if (isHeic) {
    return convertHeicToWebP(file);
  }

  // standard image to webp using canvas
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Canvas conversion failed'));
        },
        'image/webp',
        0.8
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
}

export async function convertToHEIC(file: File): Promise<Blob> {
  // browser-side HEIC generation is extremely rare/unsupported by libraries
  // mostly because HEIC is a licensed format.
  // We'll focus on HEIC -> WebP/JPG and WebP -> JPG/PNG etc.
  // If the user wants WebP specifically, we provide that.
  throw new Error('Định dạng HEIC không hỗ trợ xuất từ trình duyệt. Hãy chọn WebP hoặc JPG.');
}

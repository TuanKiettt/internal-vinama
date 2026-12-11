import { getRegion, type RegionId } from './data';

export async function createPhotoResult(photo: Blob, region: RegionId, signal: AbortSignal): Promise<Blob> {
  const url = URL.createObjectURL(photo);
  try {
    const portrait = new Image();
    portrait.src = url;
    await Promise.all([portrait.decode(), document.fonts.ready]);
    signal.throwIfAborted();
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Không thể tạo ảnh trên trình duyệt này.');
    ctx.fillStyle = '#16090c';
    ctx.fillRect(0, 0, 1200, 1600);
    ctx.fillStyle = '#fdda7a';
    ctx.textAlign = 'center';
    ctx.font = '700 48px "Be Vietnam Pro", sans-serif';
    ctx.fillText('VẠN XUÂN AWARDS', 600, 100);
    ctx.drawImage(portrait, 105, 160, 990, 1320);
    ctx.strokeStyle = '#fdda7a';
    ctx.lineWidth = 3;
    ctx.strokeRect(105, 160, 990, 1320);
    ctx.font = '500 32px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`${getRegion(region).name} · Dấu ấn của bạn`, 600, 1545);
    signal.throwIfAborted();
    const result = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(Error('Không xuất được ảnh. Hãy thử lại.')), 'image/png'));
    signal.throwIfAborted();
    return result;
  } finally {
    URL.revokeObjectURL(url);
  }
}

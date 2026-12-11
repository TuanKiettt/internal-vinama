import { useRef, useState } from 'react';
import { getRegion, type RegionId } from '../lib/data';
import { FlowTop } from './FlowTop';

type ResultPageProps = {
  region: RegionId;
  image: string;
  video?: string;
  portraitLabel: string;
  onBack: () => void;
  onReplay: () => void;
};

export default function ResultPage({ region, image, video, portraitLabel, onBack, onReplay }: ResultPageProps) {
  const qr = useRef<HTMLDialogElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <section className="result-screen" aria-labelledby="result-title">
      <FlowTop active={4} onBack={onBack} />
      <div className="result-heading">
        <h1 id="result-title">Dấu ấn <span>{getRegion(region).name.replace(/^Miền /, 'miền ')}</span></h1>
        <p>{video ? 'Phát video hoặc in ảnh để lưu kỷ niệm.' : 'In ảnh để lưu kỷ niệm.'}</p>
      </div>
      <div className="result-content">
        <div className="result-demo-actions">
          <button className="primary" onClick={() => qr.current?.showModal()}>Tạo QR</button>
          <button className="secondary" disabled={!imageLoaded} onClick={() => window.print()}>In ảnh</button>
          <button className="secondary" onClick={onReplay}>Chơi lại</button>
        </div>
        <div className="result-media-grid">
          <figure>
            <div className="result-media-frame">
              {video ? (
                <video aria-label="Video kết quả" controls playsInline preload="metadata" poster={image} src={video} />
              ) : (
                <p>Chưa có video</p>
              )}
            </div>
          </figure>
          <figure>
            <div className="result-media-frame">
              <img className="print-portrait" src={image} alt={portraitLabel} onLoad={() => setImageLoaded(true)} />
            </div>
          </figure>
        </div>
      </div>
      <dialog ref={qr} className="result-qr" aria-labelledby="qr-title">
        <h2 id="qr-title">Mã QR demo</h2>
        <img src="/assets/demo/qr-placeholder.png" width="512" height="512" alt="Mã QR dẫn đến trang trống" />
        <p>Chưa có liên kết tải ảnh và video.</p>
        <form method="dialog">
          <button className="primary">Đóng</button>
        </form>
      </dialog>
    </section>
  );
}

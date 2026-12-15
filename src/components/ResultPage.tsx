import { useState } from 'react';
import { getRegion, type RegionId } from '../lib/data';
import { FlowTop } from './FlowTop';

type ResultPageProps = {
  region: RegionId;
  image: string;
  video?: string;
  isDemo: boolean;
  portraitLabel: string;
  onBack: () => void;
  onReplay: () => void;
};

export default function ResultPage({ region, image, video, isDemo, portraitLabel, onBack, onReplay }: ResultPageProps) {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <section className="result-screen" aria-labelledby="result-title">
      <FlowTop active={4} onBack={onBack} />
      <div className="result-heading">
        <h1 id="result-title">Dấu ấn <span>{getRegion(region).name.replace(/^Miền /, 'miền ')}</span></h1>
        <p>{video ? 'Phát video hoặc in ảnh để lưu kỷ niệm.' : 'In ảnh để lưu kỷ niệm.'}</p>
        {isDemo && <figure className="result-qr">
          <img src="/assets/demo/qr-placeholder.png" width="512" height="512" alt="Mã QR demo dẫn đến trang trống" />
          <figcaption>Mã QR demo</figcaption>
        </figure>}
      </div>
      <div className="result-content">
        <div className="result-demo-actions">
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
    </section>
  );
}

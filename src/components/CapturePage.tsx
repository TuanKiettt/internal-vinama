import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlobUrl } from '../hooks/useBlobUrl';
import { FlowTop } from './FlowTop';

export default function CapturePage({ photo, onPhoto, onNext, onBack }: {
  photo: Blob | null; onPhoto: (photo: Blob | null) => void; onNext: () => void; onBack: () => void;
}) {
  const [camera, setCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const video = useRef<HTMLVideoElement>(null);
  const preview = useBlobUrl(photo);
  const openOnEntry = useRef(!photo);

  const stop = useCallback(() => {
    request.current++;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    setCamera(false);
    setCameraReady(false);
  }, []);
  useEffect(() => {
    if (camera && stream.current && video.current) {
      video.current.srcObject = stream.current;
      const token = request.current;
      void video.current.play().catch(() => {
        if (token !== request.current) return;
        stop();
        setError(true);
      });
    }
  }, [camera, stop]);

  const startCamera = useCallback(async () => {
    stop();
    const token = request.current;
    setBusy(true);
    setError(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error('Camera cần HTTPS hoặc localhost.');
      const acquired = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1200 }, height: { ideal: 1600 }, aspectRatio: { ideal: 3 / 4 } }, audio: false,
      });
      if (token !== request.current) {
        acquired.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = acquired;
      setCamera(true);
    } catch (e) {
      if (token !== request.current) return;
      setError(true);
    } finally {
      if (token === request.current) setBusy(false);
    }
  }, [stop]);

  useEffect(() => {
    // Defer the initial request so Strict Mode can clean up its first setup.
    const timer = openOnEntry.current ? window.setTimeout(() => void startCamera(), 0) : undefined;
    return () => {
      window.clearTimeout(timer);
      request.current++;
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = null;
    };
  }, [startCamera]);

  async function capture() {
    const feed = video.current;
    if (!feed?.videoWidth || busy) return;
    const token = request.current;
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      // Match the centered, mirrored portrait preview on landscape webcams.
      const width = Math.min(feed.videoWidth, feed.videoHeight * 3 / 4);
      const height = width * 4 / 3;
      const unit = Math.max(1, Math.floor(Math.min(width / 3, height / 4, 480)));
      canvas.width = unit * 3;
      canvas.height = unit * 4;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(feed, (feed.videoWidth - width) / 2, (feed.videoHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
        value => value ? resolve(value) : reject(Error('Không chụp được ảnh. Hãy thử lại.')), 'image/jpeg', .95));
      if (token !== request.current) return;
      console.log('Captured photo:', { type: blob.type, size: blob.size });
      stop();
      onPhoto(blob);
      setError(false);
      setBusy(false);
    } catch (e) {
      if (token === request.current) {
        setBusy(false);
        setError(true);
      }
    }
  }

  return <section className="flow capture-flow">
    <FlowTop active={3} onBack={() => { stop(); onBack(); }} />
    <div className="center-heading">
      <div className="eyebrow">{photo ? 'Khoảnh khắc của bạn' : 'Bạn là tâm điểm'}</div>
      <h1>{photo ? <>Xác nhận <em>ảnh của bạn.</em></> : <>Lưu lại <em>khoảnh khắc bạn.</em></>}</h1>
      <p>{photo ? 'Hài lòng với bức ảnh này? Xác nhận để tạo ảnh kỷ niệm.' : 'Nhìn thẳng và giữ khuôn mặt trong khung dọc.'}</p>
    </div>
    <div className="capture-layout">
      <div className="capture-preview">
        {camera ? <><video ref={video} id="camera-feed" autoPlay playsInline muted onLoadedData={() => setCameraReady(true)} /><div className="face-guide" /></>
          : preview ? <img className="guest-photo" src={preview} alt="Ảnh vừa chụp để xác nhận" />
            : <div className="capture-empty"><span>Mở camera để chụp chân dung của bạn</span></div>}
        <span className="preview-label">{camera ? 'CAMERA TRỰC TIẾP' : photo ? 'ẢNH VỪA CHỤP · 3:4' : 'CHÂN DUNG · 3:4'}</span>
      </div>
      <div className="capture-controls">
        <div className="capture-buttons">
          {!camera && <button className="secondary" id="open-camera" disabled={busy} onClick={startCamera}>{photo ? 'Chụp lại' : error ? 'Thử mở lại camera' : 'Mở camera'}</button>}
          {camera && <button id="take-photo" className="primary shutter" disabled={!cameraReady || busy} onClick={capture}>{busy ? 'Đang chụp…' : 'Chụp ảnh'}</button>}
        </div>
        <p className={`capture-status ${error ? 'error' : ''}`} role="status">{status}</p>
      </div>
    </div>
    <div className="flow-action">
      <button className="primary" id="capture-next" disabled={!photo || camera || busy} onClick={onNext}>Xác nhận & tạo ảnh →</button>
    </div>
  </section>;
}

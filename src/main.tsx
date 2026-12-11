import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/base.css';
import './styles/react.css';
import './styles/kiosk.css';
import './styles/login.css';
import './styles/result.css';
import './styles/page-transition.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
    throw new Error('Không tìm thấy phần tử #root để khởi tạo ứng dụng.');
}

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>,
);

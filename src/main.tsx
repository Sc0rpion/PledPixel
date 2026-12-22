import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initPwaAutoUpdate} from './core/pwaUpdate';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
initPwaAutoUpdate();

import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './portrait.css';
import './immersive.css';

createRoot(document.getElementById('app')!).render(<App />);

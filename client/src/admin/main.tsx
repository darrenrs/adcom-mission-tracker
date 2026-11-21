import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/600.css';
import '@fontsource/oswald/600.css';
import '@fontsource-variable/inconsolata';
import '../styles.css';
import { AdminApp } from './AdminApp';
createRoot(document.getElementById('root')!).render(<StrictMode><AdminApp/></StrictMode>);

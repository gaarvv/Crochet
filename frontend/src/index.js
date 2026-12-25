import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/pixelify-sans/wght.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import 'lenis/dist/lenis.css';
import './index.css';
import App from './App';
import { setPixelStyles } from './pixels';

setPixelStyles();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

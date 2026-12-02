import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '../css/app.css';
import Store from './Store';
import { Admin, Login } from './Admin';

const page = location.pathname === '/admin' ? <Admin /> : location.pathname === '/login' ? <Login /> : <Store />;
createRoot(document.getElementById('app')).render(page);

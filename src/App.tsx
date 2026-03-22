import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import AdminApp from './AdminApp';
import BookingPage from './pages/BookingPage';
import { CurrencyProvider } from './lib/CurrencyContext';

function getRoute(): 'home' | 'admin' | 'booking' {
  const path = window.location.pathname;
  if (path.startsWith('/booking')) return 'booking';
  if (path.startsWith('/admin')) return 'admin';
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<'home' | 'admin' | 'booking'>(getRoute);

  useEffect(() => {
    const handler = () => setRoute(getRoute());
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  if (route === 'booking') return <BookingPage />;
  if (route === 'admin') return (
    <CurrencyProvider>
      <AdminApp />
    </CurrencyProvider>
  );
  return <HomePage />;
}

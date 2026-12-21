import { useEffect, useState } from 'react';
import { ClipboardCheck, LayoutList, Ticket } from 'lucide-react';
import { RegisterPage } from './pages/RegisterPage';
import { OrderLookupPage } from './pages/OrderLookupPage';
import { AdminPage } from './pages/AdminPage';
import { CheckinPage } from './pages/CheckinPage';

type RouteState =
  | { page: 'register' }
  | { page: 'order'; token: string }
  | { page: 'admin' }
  | { page: 'checkin' };

function parseRoute(): RouteState {
  const path = window.location.pathname;
  if (path.startsWith('/order/')) {
    const token = path.slice('/order/'.length).replace(/\/+$/, '');
    if (token) return { page: 'order', token };
  }
  if (path === '/admin') return { page: 'admin' };
  if (path === '/checkin') return { page: 'checkin' };
  return { page: 'register' };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseRoute);
  const [passcode, setPasscode] = useState<string | null>(() =>
    sessionStorage.getItem('dance_reg_admin_code')
  );

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseRoute());
  };

  const handleAuthenticated = (code: string) => {
    sessionStorage.setItem('dance_reg_admin_code', code);
    setPasscode(code);
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-16">
      <nav className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm font-extrabold tracking-tight text-stone-900"
          >
            Ritmo 報名系統
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                route.page === 'register' || route.page === 'order'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" /> 報名
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                route.page === 'admin'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 對帳
            </button>
            <button
              type="button"
              onClick={() => navigate('/checkin')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                route.page === 'checkin'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" /> 簽到
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-2xl px-4 pt-6">
        {route.page === 'register' && (
          <RegisterPage onOrderCreated={(token) => navigate(`/order/${token}`)} />
        )}
        {route.page === 'order' && (
          <OrderLookupPage token={route.token} onBackHome={() => navigate('/')} />
        )}
        {route.page === 'admin' && (
          <AdminPage
            passcode={passcode}
            onAuthenticated={handleAuthenticated}
            onOpenOrder={(token) => navigate(`/order/${token}`)}
          />
        )}
        {route.page === 'checkin' && (
          <CheckinPage passcode={passcode} onAuthenticated={handleAuthenticated} />
        )}
      </main>
    </div>
  );
}

export default App;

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
    <div className="min-h-screen pb-20 text-zinc-950">
      {/* 採用深墨色玻璃導覽列與螢光萊姆點綴，營造年輕街舞工作室識別 */}
      <nav className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#F6F5F0]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="group inline-flex items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-xs font-black text-lime-300 shadow-sm transition group-hover:rotate-[-6deg]">
              D
            </span>
            <span className="text-sm font-black tracking-tight text-zinc-950 sm:text-base">
              DANCE OR LOST
            </span>
          </button>

          <div className="flex items-center gap-1 rounded-full bg-zinc-200/70 p-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                route.page === 'register' || route.page === 'order'
                  ? 'bg-zinc-950 text-lime-300 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" /> 報名
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                route.page === 'admin'
                  ? 'bg-zinc-950 text-lime-300 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 對帳
            </button>
            <button
              type="button"
              onClick={() => navigate('/checkin')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                route.page === 'checkin'
                  ? 'bg-zinc-950 text-lime-300 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" /> 簽到
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-4 pt-6">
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

import { useEffect, useState } from 'react';
import { Check, Lock, RefreshCw, Search } from 'lucide-react';
import {
  fetchCheckinData,
  toggleCheckinItem,
  verifyAdminPasscode,
  type CheckinResponse,
} from '../api/client';

interface CheckinPageProps {
  passcode: string | null;
  onAuthenticated: (passcode: string) => void;
}

export function CheckinPage({ passcode, onAuthenticated }: CheckinPageProps) {
  const [inputCode, setInputCode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [ticketFilter, setTicketFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<CheckinResponse | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadCheckin = () => {
    if (!passcode) return;
    fetchCheckinData(passcode, ticketFilter, query)
      .then((res) => setData(res))
      .catch(() => {});
  };

  useEffect(() => {
    loadCheckin();
  }, [passcode, ticketFilter, query]);

  // 多台手機同時在門口簽到時，每 8 秒自動同步一次最新名單狀態
  useEffect(() => {
    if (!passcode || !autoRefresh) return;
    const timer = setInterval(loadCheckin, 8000);
    return () => clearInterval(timer);
  }, [passcode, autoRefresh, ticketFilter, query]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      await verifyAdminPasscode(inputCode);
      onAuthenticated(inputCode);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : '驗證失敗');
    }
  };

  const handleToggle = async (orderItemId: string) => {
    if (!passcode) return;
    setTogglingId(orderItemId);
    try {
      await toggleCheckinItem(passcode, orderItemId);
      loadCheckin();
    } finally {
      setTogglingId(null);
    }
  };

  if (!passcode) {
    return (
      <form
        onSubmit={handleLogin}
        className="mx-auto max-w-sm rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200/80"
      >
        <div className="flex items-center gap-2 text-stone-900">
          <Lock className="h-5 w-5 text-pink-600" />
          <h1 className="text-lg font-bold">現場簽到工作台</h1>
        </div>
        <p className="mt-1 text-xs text-stone-500">
          請輸入工作人員通行碼（本地預設示範碼為 salsa2026）
        </p>
        <input
          type="password"
          required
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          placeholder="請輸入通行碼"
          className="mt-4 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
        />
        {authError && <p className="mt-2 text-xs text-rose-600">{authError}</p>}
        <button
          type="submit"
          className="mt-4 w-full rounded-xl bg-stone-900 py-2.5 text-sm font-bold text-white hover:bg-stone-800"
        >
          進入簽到頁
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      {data && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTicketFilter('all')}
            className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left text-xs transition ${
              ticketFilter === 'all'
                ? 'border-stone-900 bg-stone-900 text-white'
                : 'border-stone-200 bg-white text-stone-700'
            }`}
          >
            <div className="font-bold">全部場次</div>
            <div className="opacity-75">所有已確認學員</div>
          </button>

          {data.tickets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTicketFilter(t.id)}
              className={`shrink-0 rounded-2xl border px-3.5 py-2 text-left text-xs transition ${
                ticketFilter === t.id
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 bg-white text-stone-700'
              }`}
            >
              <div className="font-bold">{t.name}</div>
              <div className="opacity-75">{t.schedule_label}</div>
            </button>
          ))}
        </div>
      )}

      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200/80">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋姓名、電話或編號"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>

          {data && (
            <div className="shrink-0 text-right">
              <div className="text-xl font-bold text-stone-900">
                {data.summary.checkedInCount}
                <span className="text-sm font-normal text-stone-500">
                  {' '}
                  / {data.summary.totalRegistered} 人已到
                </span>
              </div>
            </div>
          )}
        </div>

        {data && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone-50 px-3.5 py-2.5 text-xs text-stone-600">
            <div>
              已報名 <strong>{data.summary.totalRegistered} 人</strong> · Leader{' '}
              {data.summary.leaderCount} · Follower {data.summary.followerCount}
              <div className="mt-0.5 text-[11px] text-stone-400">
                右上「已到」：任一票種簽到過就算 1 人
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
                autoRefresh ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'
              }`}
            >
              <RefreshCw className="h-3 w-3" />
              {autoRefresh ? '自動同步中' : '手動同步'}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {data?.attendees.map((person) => (
          <div
            key={person.id}
            className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200/80 sm:p-5"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-stone-900">{person.name}</span>
              <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-pink-700">
                {person.role}
              </span>
            </div>
            <div className="mt-0.5 text-xs text-stone-400">
              電話 …{person.phone_last4} · {person.order_code}
            </div>

            <div className="mt-3 space-y-2">
              {person.items
                .filter((it) => ticketFilter === 'all' || it.ticket_type_id === ticketFilter)
                .map((item) => {
                  const checkedIn = Boolean(item.checked_in_at);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
                        checkedIn
                          ? 'border-emerald-300 bg-emerald-50/70'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-stone-900">{item.ticket_name}</div>
                        <div className="text-xs text-stone-500">{item.schedule_label}</div>
                      </div>

                      <button
                        type="button"
                        disabled={togglingId === item.id}
                        onClick={() => handleToggle(item.id)}
                        className={`min-w-[96px] rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                          checkedIn
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
                        }`}
                      >
                        {checkedIn ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3.5 w-3.5" /> {item.checked_in_at}
                          </span>
                        ) : (
                          '簽到'
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        ))}

        {data?.attendees.length === 0 && (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-stone-400">
            找不到已確認收款的學員
          </div>
        )}
      </div>
    </div>
  );
}

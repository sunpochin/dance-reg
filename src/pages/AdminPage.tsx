import { useEffect, useState } from 'react';
import { Check, Lock, Mail, Search, XCircle } from 'lucide-react';
import {
  confirmAdminOrder,
  fetchAdminOrders,
  updateAdminOrderStatus,
  verifyAdminPasscode,
  type AdminOrderDTO,
  type AdminOrdersResponse,
} from '../api/client';

interface AdminPageProps {
  passcode: string | null;
  onAuthenticated: (passcode: string) => void;
  onOpenOrder: (orderToken: string) => void;
}

const FILTER_TABS = [
  { key: 'all', label: '全部' },
  { key: 'pending_verification', label: '待對帳' },
  { key: 'pending_payment', label: '待匯款' },
  { key: 'confirmed', label: '已收款' },
  { key: 'cancelled', label: '已取消' },
  { key: 'refund_pending', label: '待退款' },
];

export function AdminPage({ passcode, onAuthenticated, onOpenOrder }: AdminPageProps) {
  const [inputCode, setInputCode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<AdminOrdersResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<AdminOrderDTO | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadOrders = () => {
    if (!passcode) return;
    setLoading(true);
    fetchAdminOrders(passcode, statusFilter, query)
      .then((res) => setData(res))
      .catch((err: Error) => setToast(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [passcode, statusFilter, query]);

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

  const handleConfirmAndSend = async () => {
    if (!passcode || !confirmTarget) return;
    setProcessing(true);
    try {
      const res = await confirmAdminOrder(passcode, confirmTarget.id);
      setToast(res.emailMessage);
      setConfirmTarget(null);
      loadOrders();
    } catch (err) {
      setToast(err instanceof Error ? err.message : '確認收款失敗');
    } finally {
      setProcessing(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    if (!passcode) return;
    try {
      await updateAdminOrderStatus(passcode, orderId, nextStatus);
      setToast('已更新訂單狀態');
      loadOrders();
    } catch (err) {
      setToast(err instanceof Error ? err.message : '更新狀態失敗');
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
          <h1 className="text-lg font-bold">管理者對帳後台</h1>
        </div>
        <p className="mt-1 text-xs text-stone-500">
          請輸入管理者通行碼（本地預設示範碼為 salsa2026）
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
          登入後台
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200/80">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const count = data?.counts[tab.key] ?? 0;
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {tab.label} {count}
              </button>
            );
          })}
        </div>

        <div className="relative mt-4">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋 姓名、Email、電話、末五碼、訂單編號"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pr-4 pl-10 text-sm outline-none focus:border-pink-500 focus:bg-white"
          />
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-2xl bg-stone-900 px-4 py-3 text-xs font-medium text-white">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-stone-400 hover:text-white">
            關閉
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="py-12 text-center text-sm text-stone-500">載入訂單中...</div>
      ) : (
        <div className="space-y-3">
          {data?.orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200/80 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-stone-900">{order.name}</span>
                    <span className="rounded-md bg-pink-50 px-2 py-0.5 text-xs font-semibold capitalize text-pink-700">
                      {order.role}
                    </span>
                    <span className="text-xs text-stone-400">{order.order_code}</span>
                  </div>
                  <div className="mt-1 text-xs text-stone-500">
                    {order.email} · {order.phone}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-bold text-stone-900">
                    NT$ {order.total_amount.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-stone-500">
                    {order.payment_last5 ? `末五碼 ${order.payment_last5}` : '尚未回報末五碼'}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {order.ticketNames.map((t) => (
                  <span
                    key={t}
                    className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => onOpenOrder(order.order_token)}
                  className="text-xs font-semibold text-stone-500 underline hover:text-stone-800"
                >
                  檢視學生查詢頁
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {order.status !== 'confirmed' && order.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-pink-700"
                    >
                      <Mail className="h-3.5 w-3.5" /> 確認收款並寄信
                    </button>
                  )}

                  {order.status === 'confirmed' && (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                      <Check className="h-3.5 w-3.5" /> 已收款
                    </span>
                  )}

                  {order.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(order.id, 'cancelled')}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> 取消訂單
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {data?.orders.length === 0 && (
            <div className="rounded-2xl bg-white p-10 text-center text-sm text-stone-400">
              沒有符合條件的訂單
            </div>
          )}
        </div>
      )}

      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-stone-900">確認收款並寄通知信？</h2>

            <div className="mt-4 space-y-2 rounded-2xl bg-stone-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">報名者</span>
                <span className="font-bold text-stone-900">{confirmTarget.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="shrink-0 text-stone-500">票種</span>
                <span className="text-right font-medium text-stone-800">
                  {confirmTarget.ticketNames.join('、')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">應付</span>
                <span className="font-bold text-stone-900">
                  NT$ {confirmTarget.total_amount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">付款回報</span>
                <span className="font-semibold text-stone-800">
                  {confirmTarget.payment_last5
                    ? `末五碼 ${confirmTarget.payment_last5}`
                    : '未填末五碼（人工確認）'}
                </span>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-stone-600">
              請先核對金額與銀行帳戶末五碼。確認後會寄「報名完成」通知信（
              {confirmTarget.locale === 'zh-TW' ? '繁體中文' : 'English'}）到{' '}
              <strong>{confirmTarget.email}</strong>。
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={processing}
                onClick={() => setConfirmTarget(null)}
                className="rounded-xl border border-stone-300 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                返回
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmAndSend}
                className="rounded-xl bg-pink-600 py-2.5 text-sm font-bold text-white hover:bg-pink-700 disabled:bg-stone-300"
              >
                {processing ? '處理中...' : '確認收款並寄信'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

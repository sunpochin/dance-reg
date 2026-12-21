import { useEffect, useState } from 'react';
import { CheckCircle2, Copy, CreditCard, ArrowLeft } from 'lucide-react';
import { fetchOrderByToken, reportOrderPayment, type OrderDetailResponse } from '../api/client';

interface OrderLookupPageProps {
  token: string;
  onBackHome: () => void;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending_payment: { label: '待匯款', className: 'bg-amber-100 text-amber-800' },
  pending_verification: { label: '已回報末五碼・待對帳', className: 'bg-sky-100 text-sky-800' },
  confirmed: { label: '已確認收款・報名完成', className: 'bg-emerald-100 text-emerald-800' },
  refund_pending: { label: '待退款', className: 'bg-orange-100 text-orange-800' },
  cancelled: { label: '已取消', className: 'bg-stone-200 text-stone-700' },
};

export function OrderLookupPage({ token, onBackHome }: OrderLookupPageProps) {
  const [data, setData] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [last5, setLast5] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadOrder = () => {
    setLoading(true);
    fetchOrderByToken(token)
      .then((res) => {
        setData(res);
        setLast5(res.order.payment_last5 || '');
        setNote(res.order.payment_note || '');
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [token]);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await reportOrderPayment(token, { paymentLast5: last5, paymentNote: note });
      setMessage('已送出匯款末五碼，主辦方對帳完成後將寄發確認信給您！');
      loadOrder();
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新失敗');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return <div className="py-16 text-center text-stone-500">載入訂單資料中...</div>;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
          {error}
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-700"
        >
          <ArrowLeft className="h-4 w-4" /> 返回報名頁
        </button>
      </div>
    );
  }

  if (!data) return null;
  const { order, items } = data;
  const badge = STATUS_BADGE[order.status] || { label: order.status, className: 'bg-stone-100' };
  const canReport = order.status === 'pending_payment' || order.status === 'pending_verification';

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border-2 border-zinc-950 bg-white p-6 shadow-[6px_6px_0px_0px_rgba(24,24,27,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-black tracking-wide text-zinc-700">
            訂單編號 {order.order_code}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${badge.className}`}>
            {badge.label}
          </span>
        </div>

        <h1 className="mt-3 text-xl font-black tracking-tight text-zinc-950">{order.event_title}</h1>
        <p className="mt-1 text-sm text-zinc-600">
          報名人：<strong>{order.name}</strong>（{order.role === 'leader' ? 'Leader' : 'Follower'}）
        </p>

        <div className="mt-4 divide-y divide-zinc-200/70 rounded-2xl bg-zinc-50 px-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-semibold text-stone-800">{item.name}</div>
                <div className="text-xs text-stone-500">{item.schedule_label}</div>
              </div>
              {item.checked_in_at && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {item.checked_in_at}
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4">
          <span className="text-sm font-bold text-zinc-600">應付總金額</span>
          <span className="text-2xl font-black text-zinc-950 tabular-nums">
            NT$ {order.total_amount.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-zinc-200 py-2.5 text-xs font-bold text-zinc-700 transition hover:border-zinc-950 hover:bg-zinc-50"
        >
          <Copy className="h-3.5 w-3.5" />
          {copied ? '已複製此訂單專屬連結！' : '複製此訂單專屬查詢連結（建議留存）'}
        </button>
      </div>

      {canReport && (
        <div className="rounded-3xl border-2 border-zinc-950 bg-white p-6 shadow-[6px_6px_0px_0px_rgba(24,24,27,0.08)]">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-black text-zinc-950">匯款資訊與末五碼回報</h2>
          </div>

          <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-zinc-950 p-4 font-sans text-sm leading-relaxed text-zinc-100">
            {order.bank_info}
          </pre>

          <form onSubmit={handleSubmitPayment} className="mt-4 space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">
                匯款帳號末五碼 *
              </label>
              <input
                required
                value={last5}
                onChange={(e) => setLast5(e.target.value)}
                maxLength={5}
                inputMode="numeric"
                placeholder="請輸入 5 位數字（如 24680）"
                className="w-full rounded-xl border-2 border-zinc-200 px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">
                備註（例如代匯人姓名 / LINE Pay）
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="選填"
                className="w-full rounded-xl border-2 border-zinc-200 px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>

            {message && (
              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                {message}
              </div>
            )}
            {error && (
              <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-zinc-950 py-3.5 text-sm font-black text-lime-300 transition hover:bg-violet-600 hover:text-white disabled:bg-zinc-200 disabled:text-zinc-400"
            >
              {saving ? '送出中...' : order.payment_last5 ? '更新末五碼' : '送出末五碼'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

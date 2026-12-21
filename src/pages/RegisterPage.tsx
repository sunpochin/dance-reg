import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, MapPin, Sparkles } from 'lucide-react';
import { calculateOrderPricing, getTicketUnitPrice } from '../../shared/pricing';
import { createOrder, fetchActiveEvent, type EventResponse } from '../api/client';

interface RegisterPageProps {
  onOrderCreated: (orderToken: string) => void;
}

export function RegisterPage({ onOrderCreated }: RegisterPageProps) {
  const [data, setData] = useState<EventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'leader' | 'follower'>('follower');
  const [locale, setLocale] = useState<'zh-TW' | 'en'>('zh-TW');
  const [paymentLast5, setPaymentLast5] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    fetchActiveEvent()
      .then((res) => {
        setData(res);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const pricing = useMemo(() => {
    if (!data) return null;
    return calculateOrderPricing({
      tickets: data.tickets,
      selectedTicketIds: selectedIds,
      earlyBirdUntil: data.event.early_bird_until,
      pricingConfig: data.event.pricingConfig,
    });
  }, [data, selectedIds]);

  const toggleTicket = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleUpgradeFullPass = () => {
    if (!data) return;
    setSelectedIds(data.tickets.map((t) => t.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || selectedIds.length === 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await createOrder({
        eventId: data.event.id,
        name,
        email,
        phone,
        role,
        locale,
        ticketIds: selectedIds,
        paymentLast5: paymentLast5.trim() || undefined,
      });
      onOrderCreated(res.orderToken);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : '送出報名失敗');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-stone-500">載入活動資訊中...</div>;
  }

  if (error || !data || !pricing) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
        {error || '無法載入活動資訊'}
      </div>
    );
  }

  const { event, tickets } = data;

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200/80">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
          <Sparkles className="h-3.5 w-3.5" />
          {pricing.isEarlyBird ? '早鳥優惠開放中' : '一般票價報名中'}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-stone-900">{event.title}</h1>
        {event.subtitle && <p className="mt-1.5 text-sm text-stone-600">{event.subtitle}</p>}
        {event.venue && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-stone-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {event.venue}
          </p>
        )}
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200/80 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-xs font-bold text-white">
              1
            </span>
            <h2 className="text-lg font-bold text-stone-900">選擇票種</h2>
          </div>

          <div className="space-y-3">
            {tickets.map((ticket) => {
              const checked = selectedIds.includes(ticket.id);
              const unitPrice = getTicketUnitPrice(ticket, pricing.isEarlyBird);
              const remaining =
                role === 'leader' ? ticket.remaining_leader ?? 0 : ticket.remaining_follower ?? 0;
              const soldOut = remaining <= 0;

              return (
                <button
                  key={ticket.id}
                  type="button"
                  disabled={soldOut && !checked}
                  onClick={() => toggleTicket(ticket.id)}
                  className={`flex w-full items-start justify-between rounded-2xl border-2 p-4 text-left transition ${
                    checked
                      ? 'border-pink-500 bg-pink-50/40'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  } ${soldOut && !checked ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                        checked
                          ? 'border-pink-500 bg-pink-500 text-white'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-stone-900">{ticket.name}</span>
                        {pricing.isEarlyBird && ticket.early_bird_price < ticket.regular_price && (
                          <span className="rounded-md bg-pink-100 px-2 py-0.5 text-xs font-semibold text-pink-700">
                            早鳥價
                          </span>
                        )}
                        {soldOut && (
                          <span className="rounded-md bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-600">
                            {role === 'leader' ? 'Leader 已滿' : 'Follower 已滿'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-stone-500">{ticket.schedule_label}</div>
                      <div className="mt-1 text-[11px] text-stone-400">
                        剩餘名額：Leader {ticket.remaining_leader ?? 0} · Follower{' '}
                        {ticket.remaining_follower ?? 0}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-base font-bold text-stone-900">
                      NT$ {unitPrice.toLocaleString()}
                    </div>
                    {pricing.isEarlyBird && ticket.early_bird_price < ticket.regular_price && (
                      <div className="text-xs text-stone-400 line-through">
                        原價 NT$ {ticket.regular_price.toLocaleString()}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {pricing.selectedCount > 0 && (
            <div className="mt-5 rounded-2xl bg-stone-900 p-4 text-white">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-stone-300">
                  已選 {pricing.selectedCount} 個票種
                </span>
                <span className="text-2xl font-bold">
                  NT$ {pricing.totalAmount.toLocaleString()}
                </span>
              </div>

              <div className="mt-2 text-xs text-stone-300">
                {pricing.isFullPass ? (
                  <span>已套用全套優惠價（省下 NT$ {pricing.savedAmount.toLocaleString()}）</span>
                ) : (
                  <span>
                    {pricing.workshopCount > 0 &&
                      `工作坊 ${pricing.workshopCount} 個票種 NT$ ${pricing.workshopSubtotal.toLocaleString()}`}
                    {pricing.workshopCount > 0 && pricing.partyCount > 0 && ' + '}
                    {pricing.partyCount > 0 &&
                      `舞會 NT$ ${pricing.partySubtotal.toLocaleString()}`}
                    {pricing.savedAmount > 0 &&
                      `（組合已省 NT$ ${pricing.savedAmount.toLocaleString()}）`}
                  </span>
                )}
              </div>

              {pricing.upsell && (
                <button
                  type="button"
                  onClick={handleUpgradeFullPass}
                  className="mt-3 flex w-full items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
                >
                  <span>
                    再加 <strong className="text-sm">NT$ {pricing.upsell.additionalAmount.toLocaleString()}</strong>{' '}
                    升級全套，多{' '}
                    {pricing.upsell.missingTickets.map((t) => `「${t.name}」`).join('、')}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-emerald-700" />
                </button>
              )}
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200/80 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-xs font-bold text-white">
              2
            </span>
            <h2 className="text-lg font-bold text-stone-900">報名資料</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">姓名 *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例：林雨潔"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">角色 *</label>
              <div className="grid grid-cols-2 gap-2">
                {(['leader', 'follower'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border py-2.5 text-sm font-semibold capitalize transition ${
                      role === r
                        ? 'border-pink-500 bg-pink-50 text-pink-700'
                        : 'border-stone-300 bg-white text-stone-600'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">Email（寄發確認信）*</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">手機號碼 *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">通知信語言</label>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as 'zh-TW' | 'en')}
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              >
                <option value="zh-TW">繁體中文</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                已匯款末五碼（可送出後再補填）
              </label>
              <input
                value={paymentLast5}
                onChange={(e) => setPaymentLast5(e.target.value)}
                maxLength={5}
                inputMode="numeric"
                placeholder="例：24680（選填）"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500"
              />
            </div>
          </div>

          {submitError && (
            <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || selectedIds.length === 0}
            className="mt-6 w-full rounded-2xl bg-pink-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {submitting
              ? '送出報名中...'
              : selectedIds.length === 0
                ? '請先選擇票種'
                : `送出報名（應付 NT$ ${pricing.totalAmount.toLocaleString()}）`}
          </button>
        </section>
      </form>
    </div>
  );
}

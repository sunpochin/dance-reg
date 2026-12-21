import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Clock, Flame, MapPin, Sparkles, Users } from 'lucide-react';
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
    return (
      <div className="space-y-4 py-8">
        <div className="h-44 animate-pulse rounded-3xl bg-zinc-200/80" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70" />
          <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70" />
        </div>
      </div>
    );
  }

  if (error || !data || !pricing) {
    return (
      <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-6 font-medium text-rose-700">
        {error || '無法載入活動資訊'}
      </div>
    );
  }

  const { event, tickets } = data;

  return (
    <div className="space-y-6">
      {/* 街舞海報風深色 Hero 區塊，使用高對比螢光萊姆與紫羅蘭光暈營造年輕張力 */}
      <header className="relative overflow-hidden rounded-3xl bg-zinc-950 p-6 text-white shadow-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-violet-600/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-lime-400/20 blur-3xl"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-3 py-1 text-xs font-black tracking-wide text-zinc-950">
              <Flame className="h-3.5 w-3.5" />
              {pricing.isEarlyBird ? 'EARLY BIRD 早鳥優惠中' : 'REGULAR 一般報名中'}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold tracking-widest text-zinc-300 uppercase">
              Workshop &amp; Social
            </span>
          </div>

          <h1 className="mt-4 text-2xl leading-tight font-black tracking-tight text-white sm:text-4xl">
            {event.title}
          </h1>

          {event.subtitle && (
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {event.subtitle}
            </p>
          )}

          {event.venue && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-lime-200 backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-lime-300" />
              <span>{event.venue}</span>
            </div>
          )}
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 01：將角色切換置於選票前，讓每張票卡的剩餘名額即時對應所選角色 */}
        <section className="rounded-3xl border-2 border-zinc-950 bg-white p-5 shadow-[6px_6px_0px_0px_rgba(24,24,27,0.08)] sm:p-7">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-xs font-black text-lime-300">
                01
              </span>
              <div>
                <h2 className="text-lg font-black tracking-tight text-zinc-950">選擇角色與課程票種</h2>
                <p className="text-xs text-zinc-500">可複選多堂工作坊，系統自動套用階梯組合優惠</p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-100 p-1">
              <span className="hidden items-center gap-1 px-2 text-[11px] font-bold text-zinc-500 sm:inline-flex">
                <Users className="h-3 w-3" /> 角色
              </span>
              {(['leader', 'follower'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-black uppercase tracking-wide transition ${
                    role === r
                      ? 'bg-zinc-950 text-lime-300 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {tickets.map((ticket) => {
              const checked = selectedIds.includes(ticket.id);
              const unitPrice = getTicketUnitPrice(ticket, pricing.isEarlyBird);
              const remaining =
                role === 'leader' ? ticket.remaining_leader ?? 0 : ticket.remaining_follower ?? 0;
              const soldOut = remaining <= 0;
              const isParty = ticket.category === 'party';

              return (
                <button
                  key={ticket.id}
                  type="button"
                  disabled={soldOut && !checked}
                  onClick={() => toggleTicket(ticket.id)}
                  className={`group flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all ${
                    checked
                      ? 'border-zinc-950 bg-lime-300/25 shadow-[4px_4px_0px_0px_#18181b]'
                      : 'border-zinc-200 bg-white hover:-translate-y-0.5 hover:border-zinc-400 hover:shadow-md'
                  } ${soldOut && !checked ? 'cursor-not-allowed opacity-45 hover:translate-y-0 hover:shadow-none' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                            isParty
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-violet-100 text-violet-800'
                          }`}
                        >
                          {isParty ? 'Party' : 'Workshop'}
                        </span>
                        {pricing.isEarlyBird && ticket.early_bird_price < ticket.regular_price && (
                          <span className="rounded-md bg-zinc-950 px-2 py-0.5 text-[10px] font-bold text-lime-300">
                            早鳥
                          </span>
                        )}
                        {soldOut && (
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            {role === 'leader' ? 'Leader 額滿' : 'Follower 額滿'}
                          </span>
                        )}
                      </div>

                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                          checked
                            ? 'border-zinc-950 bg-zinc-950 text-lime-300'
                            : 'border-zinc-300 bg-white group-hover:border-zinc-400'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-black text-zinc-950">{ticket.name}</h3>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{ticket.schedule_label}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between border-t border-zinc-200/70 pt-3">
                    <span className="text-[11px] font-semibold text-zinc-500">
                      剩餘 L {ticket.remaining_leader ?? 0} · F {ticket.remaining_follower ?? 0}
                    </span>

                    <div className="text-right tabular-nums">
                      {pricing.isEarlyBird && ticket.early_bird_price < ticket.regular_price && (
                        <div className="text-[11px] text-zinc-400 line-through">
                          NT$ {ticket.regular_price.toLocaleString()}
                        </div>
                      )}
                      <div className="text-lg leading-none font-black text-zinc-950">
                        NT$ {unitPrice.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {pricing.selectedCount > 0 && (
            <div className="mt-6 rounded-2xl bg-zinc-950 p-5 text-white shadow-lg">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-zinc-300">
                    已選 {pricing.selectedCount} 個票種
                  </span>
                  {pricing.savedAmount > 0 && (
                    <span className="rounded-full bg-lime-300 px-2.5 py-0.5 text-xs font-black text-zinc-950">
                      已省 NT$ {pricing.savedAmount.toLocaleString()}
                    </span>
                  )}
                </div>
                <span className="text-3xl font-black tracking-tight text-lime-300 tabular-nums">
                  NT$ {pricing.totalAmount.toLocaleString()}
                </span>
              </div>

              <div className="mt-2 text-xs text-zinc-400">
                {pricing.isFullPass ? (
                  <span>已套用全套優惠價（含所有工作坊與舞會）</span>
                ) : (
                  <span>
                    {pricing.workshopCount > 0 &&
                      `工作坊 ${pricing.workshopCount} 堂 NT$ ${pricing.workshopSubtotal.toLocaleString()}`}
                    {pricing.workshopCount > 0 && pricing.partyCount > 0 && ' + '}
                    {pricing.partyCount > 0 &&
                      `舞會 NT$ ${pricing.partySubtotal.toLocaleString()}`}
                  </span>
                )}
              </div>

              {pricing.upsell && (
                <button
                  type="button"
                  onClick={handleUpgradeFullPass}
                  className="mt-4 flex w-full items-center justify-between rounded-xl bg-lime-300 px-4 py-3 text-left text-xs font-bold text-zinc-950 transition hover:bg-lime-200"
                >
                  <span>
                    <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
                    再加{' '}
                    <strong className="text-sm font-black">
                      NT$ {pricing.upsell.additionalAmount.toLocaleString()}
                    </strong>{' '}
                    直接升級全套，多{' '}
                    {pricing.upsell.missingTickets.map((t) => `「${t.name}」`).join('、')}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Step 02：填寫報名資料 */}
        <section className="rounded-3xl border-2 border-zinc-950 bg-white p-5 shadow-[6px_6px_0px_0px_rgba(24,24,27,0.08)] sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-950 text-xs font-black text-lime-300">
              02
            </span>
            <div>
              <h2 className="text-lg font-black tracking-tight text-zinc-950">填寫學員資料</h2>
              <p className="text-xs text-zinc-500">送出後將產生專屬訂單連結，可隨時補填匯款末五碼</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">姓名 *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例：林雨潔"
                className="w-full rounded-xl border-2 border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">報名角色 *</label>
              <div className="grid grid-cols-2 gap-2">
                {(['leader', 'follower'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl border-2 py-2.5 text-sm font-black uppercase tracking-wide transition ${
                      role === r
                        ? 'border-zinc-950 bg-lime-300 text-zinc-950'
                        : 'border-zinc-200 bg-white text-zinc-500 hover:border-zinc-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">
                Email（寄發確認信）*
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border-2 border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">手機號碼 *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                className="w-full rounded-xl border-2 border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">通知信語言</label>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as 'zh-TW' | 'en')}
                className="w-full rounded-xl border-2 border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              >
                <option value="zh-TW">繁體中文</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-700">
                已匯款末五碼（可送出後再補填）
              </label>
              <input
                value={paymentLast5}
                onChange={(e) => setPaymentLast5(e.target.value)}
                maxLength={5}
                inputMode="numeric"
                placeholder="例：24680（選填）"
                className="w-full rounded-xl border-2 border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none transition focus:border-zinc-950"
              />
            </div>
          </div>

          {submitError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || selectedIds.length === 0}
            className="mt-6 w-full rounded-2xl bg-zinc-950 py-4 text-sm font-black tracking-wide text-lime-300 shadow-lg transition hover:bg-violet-600 hover:text-white disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none"
          >
            {submitting
              ? '送出報名中...'
              : selectedIds.length === 0
                ? '請先於上方選擇票種'
                : `送出報名・應付 NT$ ${pricing.totalAmount.toLocaleString()}`}
          </button>
        </section>
      </form>
    </div>
  );
}

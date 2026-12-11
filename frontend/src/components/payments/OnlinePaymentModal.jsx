import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { MIN_DEPOSIT_PERCENT, formatLkr, minimumDeposit } from '../../api/bookingApi';
import paymentApi from '../../api/paymentApi';

function detectCardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

function luhnCheck(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

function submitPayHereForm(checkoutUrl, payload) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkoutUrl;
  Object.entries(payload).forEach(([key, val]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = String(val ?? '');
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

/**
 * Online Payment Checkout Modal (PayHere Sri Lanka Sandbox + Built-in 3DS Demo Fallback).
 *
 * Props:
 *   reservation: {
 *     reservationType: 'ROOM' | 'HALL',
 *     id: number,
 *     reference: string,
 *     title: string,
 *     total: number | string,
 *     paid: number | string,
 *     balance: number | string,
 *     status?: string,   // 'PENDING' = just booked: the first payment must be at least the deposit
 *   }
 *   onClose: () => void
 *   onCompleted: () => void
 */
export default function OnlinePaymentModal({ reservation, onClose, onCompleted }) {
  const totalNum = Number(reservation?.total || 0);
  const paidNum = Number(reservation?.paid || 0);
  const balanceNum = Math.max(0, Number(reservation?.balance || 0));

  // A new booking is confirmed by its first payment, which must cover the deposit.
  const minAmount = reservation?.status === 'PENDING' && paidNum === 0 ? minimumDeposit(totalNum) : 0;

  const presets = useMemo(() => {
    const deposit30 = Math.min(balanceNum, Math.max(1, minimumDeposit(totalNum)));
    const half = Math.min(balanceNum, Math.max(1, Math.round(balanceNum * 0.5 * 100) / 100));
    return {
      deposit30: deposit30.toFixed(2),
      half: half.toFixed(2),
      full: balanceNum.toFixed(2),
    };
  }, [totalNum, balanceNum]);

  // step: 'AMOUNT' | 'CARD' | 'OTP' | 'RECEIPT' | 'DECLINED'
  const [step, setStep] = useState('AMOUNT');
  const [paymentType, setPaymentType] = useState(paidNum === 0 ? 'DEPOSIT' : 'FULL');
  const [amount, setAmount] = useState(paidNum === 0 ? presets.deposit30 : presets.full);
  const [paymentMethod, setPaymentMethod] = useState('CARD');

  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Card inputs
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [otp, setOtp] = useState('123456');
  const [completedPayment, setCompletedPayment] = useState(null);

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = detectCardBrand(cardDigits);

  function selectPreset(type, value) {
    setPaymentType(type);
    setAmount(value);
    setError('');
  }

  async function handleStartCheckout(e) {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid payment amount.');
      return;
    }
    if (minAmount && numAmount < minAmount - 0.001) {
      setError(`Please pay at least ${formatLkr(minAmount)} (${MIN_DEPOSIT_PERCENT}%) now to confirm your booking.`);
      return;
    }
    if (numAmount > balanceNum + 0.001) {
      setError(`Amount cannot exceed remaining balance (${formatLkr(balanceNum)}).`);
      return;
    }
    if (paymentType === 'FULL' && Math.abs(numAmount - balanceNum) > 0.009) {
      setError('Full settlement amount must equal the full remaining balance.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...(reservation.reservationType === 'HALL'
          ? { hallReservationId: reservation.id }
          : { roomBookingId: reservation.id }),
        amount: numAmount.toFixed(2),
        paymentType,
        paymentMethod,
      };
      const initiated = await paymentApi.initiateOnlinePayment(payload);
      setSession(initiated);

      if (initiated.checkoutUrl && initiated.payherePayload) {
        submitPayHereForm(initiated.checkoutUrl, initiated.payherePayload);
        return;
      }

      setStep('CARD');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start online checkout.');
    } finally {
      setBusy(false);
    }
  }

  function handleFillTestCard() {
    setCardHolder('KASUN PERERA');
    setCardNumber('4242 4242 4242 4242');
    setExpiry('12/28');
    setCvv('424');
    setError('');
  }

  function handleContinueToOtp(e) {
    e.preventDefault();
    setError('');
    if (!cardHolder.trim()) {
      setError('Please enter the cardholder name.');
      return;
    }
    if (!luhnCheck(cardDigits)) {
      setError('Invalid card number. Click "Fill Test Visa Card" to test in sandbox mode.');
      return;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      setError('Please enter expiry in MM/YY format.');
      return;
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      setError('Please enter a valid 3 or 4 digit CVV.');
      return;
    }
    setStep('OTP');
  }

  async function handleFinalizeSandbox(outcome) {
    if (!session?.payment?.id) return;
    setError('');
    if (outcome === 'SUCCESS' && !/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit 3D-Secure verification code (e.g. 123456).');
      return;
    }
    setBusy(true);
    try {
      const finalized = await paymentApi.completeSandboxPayment(session.payment.id, {
        outcome,
        cardLast4: cardDigits.slice(-4) || '4242',
        cardBrand,
      });
      setCompletedPayment(finalized);
      setStep(outcome === 'SUCCESS' ? 'RECEIPT' : 'DECLINED');
      onCompleted?.(finalized);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not finalize payment.');
    } finally {
      setBusy(false);
    }
  }

  if (!reservation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332F]/70 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E8E2D6] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#123D35] px-6 py-4 text-white">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A46D]">
              <Lock className="h-3.5 w-3.5" />
              PayHere Secure Online Checkout
            </p>
            <h2 className="mt-0.5 font-serif text-lg font-bold">
              {reservation.reference} · {reservation.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="rounded-lg p-1.5 text-white/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Step Indicator */}
          {['AMOUNT', 'CARD', 'OTP'].includes(step) && (
            <div className="mb-5 flex items-center justify-between text-[11px] font-semibold">
              {[
                { id: 'AMOUNT', label: '1. Amount' },
                { id: 'CARD', label: '2. Card Details' },
                { id: 'OTP', label: '3. 3D-Secure' },
              ].map((s, idx) => {
                const active = step === s.id;
                const passed =
                  (step === 'CARD' && idx === 0) || (step === 'OTP' && idx < 2);
                return (
                  <div key={s.id} className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 ${
                        active
                          ? 'bg-[#123D35] text-white'
                          : passed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-[#F7F4ED] text-[#26332F]/60'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Choose Amount & Payment Method */}
          {step === 'AMOUNT' && (
            <form onSubmit={handleStartCheckout} className="space-y-4">
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/70 p-3.5 text-center text-xs">
                <div>
                  <p className="text-[#26332F]/65">Total</p>
                  <p className="mt-0.5 font-bold text-[#26332F]">{formatLkr(totalNum)}</p>
                </div>
                <div>
                  <p className="text-[#26332F]/65">Paid</p>
                  <p className="mt-0.5 font-bold text-emerald-700">{formatLkr(paidNum)}</p>
                </div>
                <div>
                  <p className="text-[#26332F]/65">Balance Due</p>
                  <p className="mt-0.5 font-bold text-[#123D35]">{formatLkr(balanceNum)}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[#26332F]/80">
                  Quick Payment Option
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => selectPreset('DEPOSIT', presets.deposit30)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      paymentType === 'DEPOSIT'
                        ? 'border-[#123D35] bg-[#123D35]/5 ring-1 ring-[#123D35]'
                        : 'border-[#E8E2D6] hover:border-[#C5A46D]'
                    }`}
                  >
                    <p className="font-bold text-[#123D35]">{MIN_DEPOSIT_PERCENT}% Deposit</p>
                    <p className="mt-0.5 text-[11px] text-[#26332F]/70">
                      {formatLkr(presets.deposit30)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectPreset('PARTIAL', presets.half)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      paymentType === 'PARTIAL'
                        ? 'border-[#123D35] bg-[#123D35]/5 ring-1 ring-[#123D35]'
                        : 'border-[#E8E2D6] hover:border-[#C5A46D]'
                    }`}
                  >
                    <p className="font-bold text-[#123D35]">50% Partial</p>
                    <p className="mt-0.5 text-[11px] text-[#26332F]/70">
                      {formatLkr(presets.half)}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectPreset('FULL', presets.full)}
                    className={`rounded-xl border p-2.5 text-left text-xs transition ${
                      paymentType === 'FULL'
                        ? 'border-[#123D35] bg-[#123D35]/5 ring-1 ring-[#123D35]'
                        : 'border-[#E8E2D6] hover:border-[#C5A46D]'
                    }`}
                  >
                    <p className="font-bold text-[#123D35]">Full Balance</p>
                    <p className="mt-0.5 text-[11px] text-[#26332F]/70">
                      {formatLkr(presets.full)}
                    </p>
                  </button>
                </div>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Amount to Pay (LKR) *
                <input
                  required
                  type="number"
                  min="1"
                  max={balanceNum}
                  step="0.01"
                  value={amount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAmount(val);
                    if (Math.abs(Number(val) - balanceNum) < 0.01) {
                      setPaymentType('FULL');
                    } else if (paymentType === 'FULL') {
                      setPaymentType('PARTIAL');
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] bg-[#F7F4ED]/50 px-3.5 py-2.5 text-base font-bold text-[#123D35] focus:border-[#123D35] focus:bg-white focus:outline-none"
                />
              </label>
              {minAmount > 0 && (
                <p className="-mt-2 text-[11px] text-[#26332F]/70">
                  Pay at least <strong>{formatLkr(minAmount)}</strong> ({MIN_DEPOSIT_PERCENT}%) now and your
                  booking is confirmed straight away. You can pay the rest later online or at the hotel.
                </p>
              )}

              <div>
                <p className="mb-2 text-xs font-semibold text-[#26332F]/80">Payment Method</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition ${
                      paymentMethod === 'CARD'
                        ? 'border-[#123D35] bg-[#123D35]/5 text-[#123D35]'
                        : 'border-[#E8E2D6] text-[#26332F]/75'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-[#C5A46D]" />
                    Visa / Mastercard
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ONLINE')}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-xs font-semibold transition ${
                      paymentMethod === 'ONLINE'
                        ? 'border-[#123D35] bg-[#123D35]/5 text-[#123D35]'
                        : 'border-[#E8E2D6] text-[#26332F]/75'
                    }`}
                  >
                    <Globe className="h-4 w-4 text-[#C5A46D]" />
                    PayHere Online / QR
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#F7F4ED] px-3.5 py-2.5 text-[11px] text-[#26332F]/75">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#123D35]" />
                Encrypted checkout with MD5 signature verification &amp; 3D-Secure protection.
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#123D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E2F29] disabled:opacity-60"
              >
                <Lock className="h-4 w-4 text-[#C5A46D]" />
                {busy ? 'Creating Secure Session...' : `Proceed to Pay ${formatLkr(amount || 0)}`}
              </button>
            </form>
          )}

          {/* STEP 2: Sandbox Card Entry */}
          {step === 'CARD' && (
            <form onSubmit={handleContinueToOtp} className="space-y-4">
              {/* Visual Luxury Card Preview */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#123D35] via-[#1B5247] to-[#0E2F29] p-5 text-white shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#C5A46D]">
                    PayHere Sandbox Gateway
                  </span>
                  <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-bold">
                    {cardBrand}
                  </span>
                </div>
                <p className="mt-5 font-mono text-lg tracking-[0.2em]">
                  {cardNumber || '•••• •••• •••• ••••'}
                </p>
                <div className="mt-4 flex items-end justify-between text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-white/60">Cardholder</p>
                    <p className="font-semibold uppercase">{cardHolder || 'YOUR NAME'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-white/60">Expires</p>
                    <p className="font-mono font-semibold">{expiry || 'MM/YY'}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#C5A46D]/40 bg-[#F7F4ED] px-3.5 py-2 text-xs">
                <span className="text-[#26332F]/80">
                  Order <strong className="font-mono">{session?.orderId}</strong> ·{' '}
                  <strong>{formatLkr(session?.amount)}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleFillTestCard}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#123D35] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0E2F29]"
                >
                  <Sparkles className="h-3 w-3 text-[#C5A46D]" />
                  Fill Test Visa Card
                </button>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Cardholder Name
                <input
                  required
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="Name on card"
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 text-sm uppercase focus:border-[#123D35] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                Card Number
                <input
                  required
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 font-mono text-sm focus:border-[#123D35] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  Expiry (MM/YY)
                  <input
                    required
                    inputMode="numeric"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    placeholder="12/28"
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 font-mono text-sm focus:border-[#123D35] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-[#26332F]/80">
                  CVV
                  <input
                    required
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="424"
                    className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2 font-mono text-sm focus:border-[#123D35] focus:outline-none"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#123D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E2F29]"
              >
                Continue to 3D-Secure Verification
              </button>
            </form>
          )}

          {/* STEP 3: 3D-Secure OTP */}
          {step === 'OTP' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-4 text-center">
                <ShieldCheck className="mx-auto h-9 w-9 text-[#123D35]" />
                <h3 className="mt-2 font-serif text-lg font-bold text-[#123D35]">
                  3D-Secure Bank Verification
                </h3>
                <p className="mt-1 text-xs text-[#26332F]/75">
                  Authorizing <strong>{formatLkr(session?.amount)}</strong> on{' '}
                  <strong>
                    {cardBrand} •••• {cardDigits.slice(-4)}
                  </strong>
                  . Enter the 6-digit sandbox OTP below (default: <code className="font-mono font-bold">123456</code>).
                </p>
              </div>

              <label className="block text-xs font-semibold text-[#26332F]/80">
                6-Digit OTP Code
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-1 w-full rounded-xl border border-[#E8E2D6] px-3 py-2.5 text-center font-mono text-xl tracking-[0.4em] text-[#123D35] focus:border-[#123D35] focus:outline-none"
                />
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleFinalizeSandbox('SUCCESS')}
                className="w-full rounded-xl bg-[#123D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E2F29] disabled:opacity-60"
              >
                {busy ? 'Authorizing Payment...' : `Authorize & Pay ${formatLkr(session?.amount)}`}
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setStep('CARD')}
                  className="font-medium text-[#26332F]/70 hover:underline"
                >
                  Back to Card Details
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleFinalizeSandbox('FAILED')}
                  className="font-semibold text-rose-700 hover:underline"
                >
                  Simulate Declined Card
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Payment Success Receipt */}
          {step === 'RECEIPT' && completedPayment && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
                  Payment Verified &amp; Completed
                </p>
                <h3 className="mt-1 font-serif text-2xl font-bold text-[#123D35]">
                  {formatLkr(completedPayment.amount)}
                </h3>
              </div>

              {completedPayment.bookingConfirmed && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                  Your booking {reservation.reference} is now CONFIRMED.
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-[#E8E2D6] bg-[#F7F4ED] p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-[#26332F]/65">Transaction Ref</span>
                  <span className="font-mono font-bold text-[#123D35]">
                    {completedPayment.referenceNo}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26332F]/65">Reservation</span>
                  <span className="font-mono font-semibold">{reservation.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26332F]/65">Payment Type</span>
                  <span className="font-semibold">{completedPayment.paymentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26332F]/65">Status</span>
                  <span className="font-semibold text-emerald-700">COMPLETED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#26332F]/65">Date</span>
                  <span>{new Date(completedPayment.paidAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#123D35] hover:bg-[#F7F4ED]"
                >
                  <Printer className="h-4 w-4" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#123D35] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0E2F29]"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Declined */}
          {step === 'DECLINED' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-700">
                <AlertCircle className="h-8 w-8" />
              </div>
              <h3 className="font-serif text-xl font-bold text-[#123D35]">
                Payment Declined
              </h3>
              <p className="text-xs text-[#26332F]/75">
                Transaction <strong className="font-mono">{session?.orderId}</strong> was recorded
                as <strong>FAILED</strong>. No balance was deducted and you can retry anytime.
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#E8E2D6] px-4 py-2 text-xs font-semibold text-[#26332F]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSession(null);
                    setStep('AMOUNT');
                  }}
                  className="rounded-xl bg-[#123D35] px-4 py-2 text-xs font-semibold text-white"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

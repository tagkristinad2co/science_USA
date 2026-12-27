import React, { useState, useEffect } from 'react';
import { getOrderAccess } from '../utils/orderAccess';
import { getProduct, type Pack } from '../../shared/pricing';

interface ThankYouPageProps {
  onBackToHome: () => void;
}

interface OrderStatusResponse {
  status: 'paid' | 'pending' | 'failed';
  orderId?: string;
  pack?: Pack;
  downloadLinks?: { label: string; url: string }[];
  downloadUnavailable?: boolean;
  emailSent?: boolean;
  amount?: number;
  currency?: 'usd' | 'myr';
  downloadUrl?: string;
  downloadLink?: string;
  email?: string;
  error?: string;
}

export const ThankYouPage: React.FC<ThankYouPageProps> = ({ onBackToHome }) => {
  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState<OrderStatusResponse | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [secondsWaited, setSecondsWaited] = useState(0);

  // Identifiers were removed from the URL before Meta initialization.
  const { orderId, sessionId } = getOrderAccess();

  useEffect(() => {
    let intervalId: any = null;
    let elapsed = 0;

    const checkStatus = async () => {
      if (!orderId) {
        setLoading(false);
        setOrderData({ status: 'failed', error: 'No order identifier found.' });
        return;
      }

      try {
        const res = await fetch(
          `/api/order-status?order_id=${encodeURIComponent(orderId)}&session_id=${encodeURIComponent(sessionId)}`
        );
        const data: OrderStatusResponse = await res.json();

        if (!res.ok) {
          setOrderData({ status: 'failed', error: data.error || 'Order not found.' });
          setLoading(false);
          if (intervalId) clearInterval(intervalId);
          return;
        }
        setOrderData(data);

        if (data.status === 'paid' || data.status === 'failed') {
          setLoading(false);
          if (intervalId) clearInterval(intervalId);
          return;
        }
      } catch (err) {
        console.warn('[ThankYou] Polling status check error:', err);
      }

      elapsed += 5;
      setSecondsWaited(elapsed);

      // After 2 minutes (120 seconds), stop auto-polling and show processing message
      if (elapsed >= 120) {
        setTimedOut(true);
        setLoading(false);
        if (intervalId) clearInterval(intervalId);
      }
    };

    // Initial check
    checkStatus();

    // Poll every 5 seconds if still pending
    intervalId = setInterval(checkStatus, 5000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [orderId, sessionId]);

  // Purchase is sent by the verified paid-order server path (CAPI), not private browser pages.
  const downloadLink = orderData?.downloadLink || orderData?.downloadUrl;
  const downloadLinks = orderData?.downloadLinks ?? (downloadLink ? [{ label: 'Download your science sheets (PDF)', url: downloadLink }] : []);

  return (
    <main id="main" className="section alt" style={{ minHeight: '75vh', display: 'flex', alignItems: 'center' }}>
      <div className="ebook-shell center">
        <div
          style={{
            background: '#fff',
            borderRadius: '24px',
            border: '1px solid #dbe5f5',
            boxShadow: 'var(--shadow)',
            padding: '40px 24px',
            maxWidth: '600px',
            margin: '0 auto',
          }}
        >
          {loading && !orderData?.status && (
            <div>
              <div style={{ fontSize: '42px', marginBottom: '14px' }}>⏳</div>
              <h2>Confirming your payment with Stripe…</h2>
              <p style={{ color: '#5a667f', fontSize: '15px' }}>
                Please wait while we confirm your transaction.
              </p>
            </div>
          )}

          {orderData?.status === 'paid' && (
            <div>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>🎉</div>
              <h1 style={{ fontSize: '32px', marginBottom: '12px', color: 'var(--navy)' }}>
                Payment successful!
              </h1>
              <div
                style={{
                  background: '#f4f0ff',
                  border: '1px solid #dcd3f8',
                  borderRadius: '12px',
                  padding: '10px 18px',
                  fontWeight: 800,
                  color: 'var(--navy)',
                  fontSize: '15px',
                  display: 'inline-block',
                  marginBottom: '20px',
                }}
              >
                {orderData.pack ? getProduct(orderData.pack).title : 'Science Made Visual'}
              </div>

              <p style={{ color: '#5a667f', fontSize: '15px', lineHeight: 1.6, marginBottom: '28px' }}>
                Your order is confirmed! Use the download button(s) below to access the files included in your purchase.
              </p>

              <div style={{ display: 'grid', gap: '12px', justifyItems: 'center' }}>
                {downloadLinks.map(resource => (
                  <button key={resource.label} type="button"
                    onClick={() => window.open(resource.url, '_blank', 'noopener,noreferrer')}
                    className="btn-lime" style={{ display: 'inline-flex', width: '100%', maxWidth: '440px', textDecoration: 'none' }}>
                    {resource.label} →
                  </button>
                ))}
              </div>
              {downloadLinks.length === 0 && (
                <p role="alert" style={{ color: '#991b1b' }}>
                  Payment is confirmed, but the files are temporarily unavailable. Contact support.mathceria@gmail.com with your order number ({orderId}).
                </p>
              )}
              <p style={{ fontSize: '13px', color: '#65728d', marginTop: '24px', lineHeight: 1.6 }}>
                {orderData.emailSent
                  ? 'We have also sent a confirmation email with your download link(s).'
                  : 'Your confirmation email may take a little longer to arrive. Keep this private order page for access.'}
              </p>

              <div style={{ marginTop: '28px', borderTop: '1px solid #edf1f7', paddingTop: '20px' }}>
                <button
                  type="button"
                  onClick={onBackToHome}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--purple)',
                    fontWeight: 700,
                    textDecoration: 'underline',
                    fontSize: '14px',
                    cursor: 'pointer',
                  }}
                >
                  ← Return to home page
                </button>
              </div>
            </div>
          )}

          {orderData?.status === 'pending' && !timedOut && (
            <div>
              <div style={{ fontSize: '42px', marginBottom: '14px' }}>⏳</div>
              <h2>Confirming your payment with Stripe…</h2>
              <p style={{ color: '#5a667f', fontSize: '15px', lineHeight: 1.6 }}>
                Please wait while we confirm your transaction. This page will update automatically.
              </p>
              <div style={{ fontSize: '12px', color: '#7a8599', marginTop: '16px' }}>
                Checking status… ({secondsWaited}s)
              </div>
            </div>
          )}

          {orderData?.status === 'pending' && timedOut && (
            <div>
              <div style={{ fontSize: '42px', marginBottom: '14px' }}>ℹ️</div>
              <h2>Still processing</h2>
              <p style={{ color: '#5a667f', fontSize: '15px', lineHeight: 1.6 }}>
                Still processing. Some bank payments take a few minutes. We'll email your download link as soon as it's confirmed. Order number: <strong style={{ color: 'var(--navy)' }}>{orderId}</strong>.
              </p>
              <button
                type="button"
                className="btn-lime"
                onClick={onBackToHome}
                style={{ marginTop: '24px', width: '100%', maxWidth: '360px' }}
              >
                RETURN TO HOME →
              </button>
            </div>
          )}

          {orderData?.status === 'failed' && (
            <div>
              <div style={{ fontSize: '42px', marginBottom: '14px' }}>❌</div>
              <h2>Payment wasn't completed.</h2>
              <p style={{ color: '#5a667f', fontSize: '15px', lineHeight: 1.6, marginBottom: '24px' }}>
                {orderData.error ? 'We could not retrieve this order. Check your private order link or contact support with your order number.' : 'The transaction was cancelled or unsuccessful. No charge was completed.'}
              </p>
              <button
                type="button"
                className="btn-lime"
                onClick={onBackToHome}
                style={{ width: '100%', maxWidth: '360px' }}
              >
                TRY AGAIN →
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

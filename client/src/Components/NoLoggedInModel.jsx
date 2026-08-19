import React from 'react'

export default function NotLoggedInModal({ visible, onClose, navigate, message, allowDismiss = false }) {
  if (!visible) return null;

  const handleLogin = () => {
    onClose();
    if (navigate) navigate('/login');
  };

  const handleBackdropClick = () => {
    if (allowDismiss) onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(10,5,3,0.6)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="not-logged-in-title"
      onClick={handleBackdropClick}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-lg)',
          padding: '32px',
          maxWidth: 360,
          width: '100%',
          textAlign: 'center',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'rgba(200,64,10,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <i className="fa fa-user-lock" style={{ color: 'var(--primary)', fontSize: '1.2rem' }} />
        </div>

        <h3
          id="not-logged-in-title"
          style={{
            fontFamily: "'Playfair Display', serif",
            fontWeight: 800,
            fontSize: '1.2rem',
            color: 'var(--dark)',
            marginBottom: 8,
          }}
        >
          You're not logged in
        </h3>
        <p style={{ color: 'var(--gray)', fontSize: '0.88rem', marginBottom: 24 }}>
          {message || 'Log in to unlock the full service — track orders, save favorites, and book tables.'}
        </p>

        <div style={{ display: 'flex', gap: 10 }}>
          {allowDismiss && (
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: 50,
                border: '1.5px solid var(--border, #e5e7eb)',
                background: '#fff',
                color: 'var(--gray)',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              Maybe Later
            </button>
          )}
          <button
            onClick={handleLogin}
            autoFocus
            style={{
              flex: 1,
              padding: '12px',
              borderRadius: 50,
              border: 'none',
              background: 'var(--primary)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            Log In
          </button>
        </div>
      </div>
    </div>
  );
}
import React from 'react'

export default function HeroSection({ title, subtitle }) {
    return (
        <div
            style={{
                background: `linear-gradient(135deg, var(--accent) 0%, #282846 100%)`,
                padding: 'clamp(36px, 6vw, 60px) 0 clamp(32px, 5vw, 48px)',
                position: 'relative',
                overflow: 'hidden',
            }}
            className="mb-4 mb-md-5"
        >
            {/* Decorative glow elements */}
            <div
                style={{
                    position: 'absolute',
                    top: -100, right: -100,
                    width: 320, height: 320,
                    background: 'radial-gradient(circle, rgba(244,160,68,0.2) 0%, transparent 70%)',
                    pointerEvents: 'none',
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    bottom: -80, left: -80,
                    width: 240, height: 240,
                    background: 'radial-gradient(circle, rgba(200,64,10,0.18) 0%, transparent 70%)',
                    pointerEvents: 'none',
                }}
            />

            <div className="container-xxl" style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                    <div
                        style={{
                            width: 'clamp(38px, 4vw, 48px)',
                            height: 'clamp(38px, 4vw, 48px)',
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(200,64,10,0.22)',
                            border: '1px solid rgba(200,64,10,0.4)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 4px 14px rgba(200,64,10,0.25)',
                        }}
                    >
                        <i className="fa fa-utensils" style={{ color: 'var(--secondary)', fontSize: 'clamp(0.95rem, 2vw, 1.2rem)' }}></i>
                    </div>
                    <h1
                        style={{
                            fontFamily: "'Playfair Display', serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.6rem, 4.5vw, 2.8rem)',
                            color: '#fff',
                            margin: 0,
                            letterSpacing: '-0.01em',
                            lineHeight: 1.2,
                        }}
                    >
                        {title}
                    </h1>
                </div>

                {subtitle && (
                    <p
                        style={{
                            color: 'rgba(255,255,255,0.72)',
                            fontSize: 'clamp(0.82rem, 1.8vw, 0.95rem)',
                            margin: '0 0 16px 0',
                            maxWidth: 540,
                            lineHeight: 1.6,
                        }}
                    >
                        {subtitle}
                    </p>
                )}

                <nav aria-label="breadcrumb">
                    <ol
                        className="breadcrumb mb-0"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: '0.82rem',
                            listStyle: 'none',
                            padding: 0,
                            margin: 0,
                        }}
                    >
                        <li>
                            <a
                                href="/"
                                style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.2s ease' }}
                                onMouseEnter={(e) => (e.target.style.color = '#fff')}
                                onMouseLeave={(e) => (e.target.style.color = 'rgba(255,255,255,0.6)')}
                            >
                                Home
                            </a>
                        </li>
                        <li aria-hidden="true">
                            <i className="fa fa-chevron-right" style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)' }}></i>
                        </li>
                        <li
                            aria-current="page"
                            style={{ color: 'var(--secondary)', fontWeight: 600 }}
                        >
                            {title}
                        </li>
                    </ol>
                </nav>
            </div>
        </div>
    )
}
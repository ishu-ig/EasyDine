import React from 'react'

export default function HeroSection({ title, subtitle }) {
    return (
        <div
            style={{
                background: `linear-gradient(135deg, var(--accent) 0%, #2d2d4e 100%)`,
                padding: '56px 0 48px',
                position: 'relative',
                overflow: 'hidden',
            }}
            className="mb-5"
        >
            {/* Decorative glow */}
            <div
                style={{
                    position: 'absolute',
                    top: -100, right: -100,
                    width: 320, height: 320,
                    background: 'radial-gradient(circle, rgba(244,160,68,0.16) 0%, transparent 70%)',
                    pointerEvents: 'none',
                }}
            />

            <div className="container-xxl" style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div
                        style={{
                            width: 44, height: 44,
                            borderRadius: 'var(--radius-sm)',
                            background: 'rgba(200,64,10,0.18)',
                            border: '1px solid rgba(200,64,10,0.35)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                        }}
                    >
                        <i className="fa fa-utensils" style={{ color: 'var(--secondary)', fontSize: '1.1rem' }}></i>
                    </div>
                    <h1
                        style={{
                            fontFamily: "'Playfair Display', serif",
                            fontWeight: 900,
                            fontSize: 'clamp(1.9rem, 4vw, 2.8rem)',
                            color: '#fff',
                            margin: 0,
                            letterSpacing: '-0.01em',
                        }}
                    >
                        {title}
                    </h1>
                </div>

                {subtitle && (
                    <p
                        style={{
                            color: 'rgba(255,255,255,0.6)',
                            fontSize: '0.92rem',
                            margin: '0 0 18px 56px',
                            maxWidth: 460,
                        }}
                    >
                        {subtitle}
                    </p>
                )}

                <nav aria-label="breadcrumb" style={{ marginLeft: 56 }}>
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
                                href="#"
                                style={{ color: 'rgba(255,255,255,0.55)', textDecoration: 'none' }}
                            >
                                Home
                            </a>
                        </li>
                        <li aria-hidden="true">
                            <i className="fa fa-chevron-right" style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)' }}></i>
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
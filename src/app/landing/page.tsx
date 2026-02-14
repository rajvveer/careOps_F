'use client';
import './landing.css';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
    Calendar,
    MessageSquare,
    ClipboardList,
    Package,
    Users,
    ArrowRight,
    Sparkles,
    BarChart3,
    Shield,
    Zap,
    CheckCircle,
    Star,
} from 'lucide-react';

/* ───────────────── Intersection Observer Hook ───────────────── */
function useReveal() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add('revealed');
                    observer.unobserve(el);
                }
            },
            { threshold: 0.15 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return ref;
}

/* ─────────────────── Animated Section Wrapper ─────────────────── */
function Reveal({
    children,
    direction = 'up',
    delay = 0,
    className = '',
}: {
    children: React.ReactNode;
    direction?: 'up' | 'left' | 'right';
    delay?: number;
    className?: string;
}) {
    const ref = useReveal();

    const dirClass =
        direction === 'left'
            ? 'reveal-left'
            : direction === 'right'
                ? 'reveal-right'
                : 'reveal-up';

    return (
        <div
            ref={ref}
            className={`reveal ${dirClass} ${className}`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            {children}
        </div>
    );
}

/* ─────────────────── Feature Card ─────────────────── */
function FeatureCard({
    icon: Icon,
    title,
    desc,
    delay,
}: {
    icon: React.ElementType;
    title: string;
    desc: string;
    delay: number;
}) {
    const ref = useReveal();

    return (
        <div
            ref={ref}
            className="reveal reveal-up feature-card"
            style={{ transitionDelay: `${delay}ms` }}
        >
            <div className="feature-icon-wrap">
                <Icon size={24} />
            </div>
            <h3 className="feature-title">{title}</h3>
            <p className="feature-desc">{desc}</p>
        </div>
    );
}

/* ─────────────────── Stat Counter ─────────────────── */
function Stat({ value, label, delay }: { value: string; label: string; delay: number }) {
    const ref = useReveal();

    return (
        <div ref={ref} className="reveal reveal-up stat-item" style={{ transitionDelay: `${delay}ms` }}>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
        </div>
    );
}

/* ═══════════════════════════ PAGE ═══════════════════════════ */
export default function LandingPage() {
    return (
        <div className="landing-root">
            {/* ── Navbar ── */}
            <nav className="landing-nav">
                <div className="nav-inner">
                    <Link href="/" className="nav-brand">
                        <div className="brand-icon">
                            <Sparkles size={20} />
                        </div>
                        <span className="brand-name">CareOps</span>
                    </Link>

                    <div className="nav-links">
                        <a href="#features">Features</a>
                        <a href="#how-it-works">How It Works</a>
                        <a href="#testimonials">Testimonials</a>
                    </div>

                    <div className="nav-actions">
                        <Link href="/login" className="btn-ghost">
                            Sign In
                        </Link>
                        <Link href="/register" className="btn-solid">
                            Get Started <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            </nav>

            {/* ── Hero — Side-by-side ── */}
            <section className="hero-section">
                <div className="hero-inner">
                    <Reveal direction="left" className="hero-text">
                        <span className="hero-badge">
                            <Zap size={14} /> Built for modern service businesses
                        </span>
                        <h1 className="hero-heading">
                            Run your entire business from <span className="text-highlight">one place.</span>
                        </h1>
                        <p className="hero-subtext">
                            Bookings, messaging, forms, inventory, and staff management — all unified in one
                            intuitive platform powered by AI.
                        </p>
                        <div className="hero-cta-row">
                            <Link href="/register" className="btn-primary-lg">
                                Start Free Today <ArrowRight size={18} />
                            </Link>
                            <Link href="/login" className="btn-outline-lg">
                                Sign In
                            </Link>
                        </div>
                        <div className="hero-trust">
                            <div className="trust-avatars">
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className="trust-avatar" style={{ zIndex: 5 - i }}>
                                        <Users size={14} />
                                    </div>
                                ))}
                            </div>
                            <span className="trust-text">
                                Trusted by <strong>500+</strong> businesses
                            </span>
                        </div>
                    </Reveal>

                    <Reveal direction="right" delay={200} className="hero-visual">
                        <div className="dashboard-preview">
                            {/* Mini dashboard mockup */}
                            <div className="preview-header">
                                <div className="preview-dots">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>
                                <span className="preview-title">CareOps Dashboard</span>
                            </div>
                            <div className="preview-body">
                                <div className="preview-sidebar">
                                    {['Analytics', 'Bookings', 'Inbox', 'Forms'].map((item) => (
                                        <div key={item} className="sidebar-item">
                                            <div className="sidebar-dot"></div>
                                            {item}
                                        </div>
                                    ))}
                                </div>
                                <div className="preview-main">
                                    <div className="preview-stat-row">
                                        {[
                                            { label: 'Bookings', val: '128' },
                                            { label: 'Messages', val: '64' },
                                            { label: 'Revenue', val: '$12.4k' },
                                        ].map((s) => (
                                            <div key={s.label} className="mini-stat">
                                                <span className="mini-stat-val">{s.val}</span>
                                                <span className="mini-stat-label">{s.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="preview-chart">
                                        <div className="chart-bar" style={{ height: '40%' }}></div>
                                        <div className="chart-bar" style={{ height: '65%' }}></div>
                                        <div className="chart-bar" style={{ height: '50%' }}></div>
                                        <div className="chart-bar" style={{ height: '80%' }}></div>
                                        <div className="chart-bar" style={{ height: '70%' }}></div>
                                        <div className="chart-bar" style={{ height: '90%' }}></div>
                                        <div className="chart-bar" style={{ height: '60%' }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ── Stats Bar ── */}
            <section className="stats-section">
                <Stat value="500+" label="Active Businesses" delay={0} />
                <Stat value="50k+" label="Bookings Managed" delay={100} />
                <Stat value="99.9%" label="Uptime" delay={200} />
                <Stat value="4.9★" label="User Rating" delay={300} />
            </section>

            {/* ── Features — Grid ── */}
            <section id="features" className="features-section">
                <Reveal className="section-header">
                    <span className="section-badge">Features</span>
                    <h2 className="section-heading">Everything you need to operate</h2>
                    <p className="section-subtext">
                        Six powerful modules working together seamlessly.
                    </p>
                </Reveal>

                <div className="features-grid">
                    <FeatureCard
                        icon={Calendar}
                        title="Smart Bookings"
                        desc="Online scheduling with availability management and automated reminders."
                        delay={0}
                    />
                    <FeatureCard
                        icon={MessageSquare}
                        title="Unified Inbox"
                        desc="All customer messages in one place — email, WhatsApp, and in-app chat."
                        delay={100}
                    />
                    <FeatureCard
                        icon={ClipboardList}
                        title="Dynamic Forms"
                        desc="Build intake forms, surveys, and waivers with drag-and-drop ease."
                        delay={200}
                    />
                    <FeatureCard
                        icon={Package}
                        title="Inventory Tracking"
                        desc="Real-time stock levels with AI-powered reorder suggestions."
                        delay={300}
                    />
                    <FeatureCard
                        icon={BarChart3}
                        title="Analytics Dashboard"
                        desc="Beautiful reports on revenue, bookings, and customer trends."
                        delay={400}
                    />
                    <FeatureCard
                        icon={Users}
                        title="Staff Management"
                        desc="Roles, permissions, and schedules for your entire team."
                        delay={500}
                    />
                </div>
            </section>

            {/* ── How it Works — Side-by-side Steps ── */}
            <section id="how-it-works" className="how-section">
                <Reveal className="section-header">
                    <span className="section-badge">How It Works</span>
                    <h2 className="section-heading">Up and running in minutes</h2>
                </Reveal>

                <div className="steps-list">
                    {[
                        {
                            num: '01',
                            title: 'Create your workspace',
                            desc: 'Sign up and set up your business profile in under 2 minutes.',
                            icon: Sparkles,
                        },
                        {
                            num: '02',
                            title: 'Configure your services',
                            desc: 'Add your offerings, set availability, and customize forms.',
                            icon: ClipboardList,
                        },
                        {
                            num: '03',
                            title: 'Share your booking link',
                            desc: 'Customers can book, fill forms, and pay through your public page.',
                            icon: ArrowRight,
                        },
                        {
                            num: '04',
                            title: 'Manage everything centrally',
                            desc: 'Track bookings, respond to messages, and view analytics — all in one view.',
                            icon: BarChart3,
                        },
                    ].map((step, i) => (
                        <Reveal
                            key={step.num}
                            direction={i % 2 === 0 ? 'left' : 'right'}
                            delay={i * 150}
                            className="step-card"
                        >
                            <div className="step-num">{step.num}</div>
                            <div className="step-content">
                                <h3 className="step-title">{step.title}</h3>
                                <p className="step-desc">{step.desc}</p>
                            </div>
                            <div className="step-icon">
                                <step.icon size={24} />
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ── Testimonials ── */}
            <section id="testimonials" className="testimonials-section">
                <Reveal className="section-header">
                    <span className="section-badge">Testimonials</span>
                    <h2 className="section-heading">Loved by business owners</h2>
                </Reveal>

                <div className="testimonials-grid">
                    {[
                        {
                            name: 'Sarah Chen',
                            role: 'Spa Owner',
                            quote:
                                'CareOps replaced 4 different tools for us. Bookings, forms, messaging — it all just works beautifully.',
                        },
                        {
                            name: 'Marcus Johnson',
                            role: 'Clinic Manager',
                            quote:
                                'The AI suggestions for inventory saved us hours every week. The dashboard gives me a clear picture instantly.',
                        },
                        {
                            name: 'Priya Patel',
                            role: 'Salon Director',
                            quote:
                                'My staff picked it up in a day. The booking page our clients see is clean, fast, and professional.',
                        },
                    ].map((t, i) => (
                        <Reveal key={t.name} delay={i * 150} className="testimonial-card">
                            <div className="testimonial-stars">
                                {[1, 2, 3, 4, 5].map((s) => (
                                    <Star key={s} size={16} fill="currentColor" />
                                ))}
                            </div>
                            <p className="testimonial-quote">&ldquo;{t.quote}&rdquo;</p>
                            <div className="testimonial-author">
                                <div className="author-avatar">{t.name[0]}</div>
                                <div>
                                    <div className="author-name">{t.name}</div>
                                    <div className="author-role">{t.role}</div>
                                </div>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </section>

            {/* ── CTA Section ── */}
            <section className="cta-section">
                <Reveal>
                    <div className="cta-inner">
                        <h2 className="cta-heading">Ready to streamline your business?</h2>
                        <p className="cta-subtext">
                            Join hundreds of service businesses using CareOps to save time and delight customers.
                        </p>
                        <div className="cta-actions">
                            <Link href="/register" className="btn-primary-lg btn-white">
                                Get Started Free <ArrowRight size={18} />
                            </Link>
                        </div>
                        <div className="cta-features">
                            {['No credit card required', 'Free forever plan', 'Setup in 2 minutes'].map((f) => (
                                <span key={f} className="cta-feature">
                                    <CheckCircle size={16} /> {f}
                                </span>
                            ))}
                        </div>
                    </div>
                </Reveal>
            </section>

            {/* ── Footer ── */}
            <footer className="landing-footer">
                <div className="footer-inner">
                    <div className="footer-brand">
                        <div className="brand-icon small">
                            <Sparkles size={16} />
                        </div>
                        <span className="brand-name">CareOps</span>
                    </div>
                    <p className="footer-copy">© 2026 CareOps. All rights reserved.</p>
                    <div className="footer-links">
                        <a href="#">Privacy</a>
                        <a href="#">Terms</a>
                        <a href="#">Contact</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}

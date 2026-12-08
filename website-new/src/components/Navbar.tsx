'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'Features', href: '/features' },
  { name: 'Screenshots', href: '/screenshots' },
  { name: 'Download', href: '/download' },
  { name: 'About', href: '/about' },
  { name: 'FAQ', href: '/faq' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-deep/95 backdrop-blur-md border-b border-glassBorder'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="relative w-10 h-10">
              <svg
                className="w-full h-full fill-current"
                viewBox="0 0 64 36"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="infinityGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#FAFAFA;stop-opacity:1" />
                    <stop offset="50%" style="stop-color:#2563EB;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#EF4444;stop-opacity:1" />
                  </linearGradient>
                </defs>
                <path
                  d="M18 8C11.373 8 6 12.477 6 18C6 23.523 11.373 28 18 28C25.5 28 30.5 18 32 18C33.5 18 38.5 8 46 8C52.627 8 58 12.477 58 18C58 23.523 52.627 28 46 28C38.5 28 33.5 18 32 18C30.5 18 25.5 8 18 8Z"
                  stroke="url(#infinityGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path d="M20 8H16M44 8H48M20 28H16M44 28H48" stroke="#FAFAFA" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <div className="absolute -inset-1 bg-gradient-to-r from-electric to-crimson rounded-full blur opacity-30 animate-pulse-glow"/>
            </div>
            <span className="font-display font-bold text-xl tracking-tight">
              <span className="text-chrome">OPEN-</span><span className="text-crimson">VERSE</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="text-chrome/70 hover:text-chrome transition-colors font-medium text-sm"
              >
                {link.name}
              </Link>
            ))}
            <Link
              href="/get-started"
              className="cta-gradient text-chrome px-5 py-2 rounded-full text-sm font-semibold hover:scale-105"
            >
              Get Started →
            </Link>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="text-chrome hover:text-electric transition-colors"
              aria-label="Toggle menu"
            >
              {mobileOpen ? '✕' : '☰'}
            </button>
            <Link
              href="/get-started"
              className="cta-gradient text-chrome px-4 py-1.5 rounded-full text-xs font-semibold"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-deep/98 backdrop-blur-md border-b border-glassBorder">
          <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block text-chrome/70 hover:text-chrome py-2 transition-colors"
              >
                {link.name}
              </Link>
            ))}
            <Link
              href="/get-started"
              onClick={() => setMobileOpen(false)}
              className="cta-gradient text-chrome text-center px-6 py-3 rounded-lg font-semibold block"
            >
              Get Started →
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

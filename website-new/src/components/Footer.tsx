import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-glassBorder bg-deep/80 backdrop-blur-sm pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-10">
          <div className="flex items-center gap-3">
            <svg
              className="w-8 h-8 fill-current"
              viewBox="0 0 64 36"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="footerInfinityGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#FAFAFA;stop-opacity:1" />
                  <stop offset="50%" style="stop-color:#2563EB;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#EF4444;stop-opacity:1" />
                </defs>
                <path
                  d="M18 8C11.373 8 6 12.477 6 18C6 23.523 11.373 28 18 28C25.5 28 30.5 18 32 18C33.5 18 38.5 8 46 8C52.627 8 58 12.477 58 18C58 23.523 52.627 28 46 28C38.5 28 33.5 18 32 18C30.5 18 25.5 8 18 8Z"
                  stroke="url(#footerInfinityGrad)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </defs>
            </svg>
            <span className="font-display font-bold text-lg tracking-tight">
              <span className="text-chrome">OPEN-</span><span className="text-crimson">VERSE</span>
            </span>
          </div>

          <div className="flex items-center gap-6 text-chrome/50 text-sm">
            <a href="https://github.com/cn2-dev/open-verse-releases" target="_blank" rel="noopener noreferrer" className="hover:text-chrome transition-colors">
              GitHub
            </a>
            <a href="https://discord.gg/openverse" target="_blank" rel="noopener noreferrer" className="hover:text-chrome transition-colors">
              Discord
            </a>
            <a href="https://youtube.com/@openverse" target="_blank" rel="noopener noreferrer" className="hover:text-chrome transition-colors">
              YouTube
            </a>
            <a href="https://x.com/openverse" target="_blank" rel="noopener noreferrer" className="hover:text-chrome transition-colors">
              X
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          <div>
            <h4 className="text-chrome font-semibold mb-4">Product</h4>
            <ul className="space-y-2 text-chrome/60 text-sm">
              <li><Link href="/features" className="hover:text-chrome transition-colors">Features</Link></li>
              <li><Link href="/download" className="hover:text-chrome transition-colors">Download</Link></li>
              <li><Link href="/docs" className="hover:text-chrome transition-colors">Docs</Link></li>
              <li><Link href="/community" className="hover:text-chrome transition-colors">Community</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-chrome font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-chrome/60 text-sm">
              <li><Link href="/about" className="hover:text-chrome transition-colors">About</Link></li>
              <li><Link href="/faq" className="hover:text-chrome transition-colors">FAQ</Link></li>
              <li><Link href="/get-started" className="hover:text-chrome transition-colors">Get Started</Link></li>
              <li><a href="#" className="hover:text-chrome transition-colors">Contact</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-chrome font-semibold mb-4">Legal</h4>
            <ul className="space-y-2 text-chrome/60 text-sm">
              <li><a href="#" className="hover:text-chrome transition-colors">Privacy</a></li>
              <li><a href="#" className="hover:text-chrome transition-colors">Terms</a></li>
              <li><a href="#" className="hover:text-chrome transition-colors">License</a></li>
              <li><a href="#" className="hover:text-chrome transition-colors">Security</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-chrome font-semibold mb-4">Platforms</h4>
            <ul className="space-y-2 text-chrome/60 text-sm flex flex-wrap gap-2">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-500"></span> Windows
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-gray-500"></span> macOS
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-yellow-500"></span> Linux
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-green-500"></span> Android
              </span>
            </ul>
          </div>
        </div>

        <div className="border-t border-glassBorder pt-8">
          <p className="text-chrome/40 text-xs text-center">
            © 2026 Open-Verse. All rights reserved. Built with the Orbital Infinity design system.
          </p>
        </div>
      </div>
    </footer>
  );
}

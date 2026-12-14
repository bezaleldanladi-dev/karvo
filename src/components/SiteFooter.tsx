import { Mail, MapPin, Phone } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { KarvoLogo } from './KarvoLogo';

export function SiteFooter() {
  const {
    view,
    setView,
    setFilters,
    isSignedIn,
    accountUser,
    openAuthModal,
    showToast,
  } = useMarketplace();

  const handleBrowseMarketplace = () => {
    setFilters((prev) => ({ ...prev, query: '', make: 'All', dealerId: 'All' }));
    setView('marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAboutClick = () => {
    if (view !== 'landing') {
      setView('landing');
      window.setTimeout(() => {
        document.getElementById('about-us-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('about-us-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleContactScroll = () => {
    document.getElementById('contact-us-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-white border-t border-slate-200 pt-12 pb-6 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-100">
          <div id="contact-us-section" className="md:col-span-5 space-y-4">
            <div>
              <KarvoLogo size="md" />
              <p className="mt-2.5 text-xs text-slate-500 max-w-xs leading-relaxed">
                Buy and sell cars with verified dealers across Nigeria.
              </p>
            </div>

            <div className="space-y-2 pt-1 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">Contact KARVO</p>
              <a
                href="mailto:Karvogroup@outlook.com"
                className="flex items-center gap-2 hover:text-slate-900 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Karvogroup@outlook.com</span>
              </a>
              <a
                href="tel:+2348071286725"
                className="flex items-center gap-2 hover:text-slate-900 transition-colors font-mono"
              >
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>+2348071286725</span>
              </a>
              <p className="flex items-start gap-2 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>Army estate, Effurun Warri, Delta state</span>
              </p>
            </div>
          </div>

          <div className="md:col-span-7 grid grid-cols-3 gap-6 text-xs">
            <div>
              <p className="font-semibold text-slate-900 mb-3">Marketplace</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={handleBrowseMarketplace}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Browse Cars
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setView('community')}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Verified Dealers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setView('community')}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Community
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-3">Company</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={handleAboutClick}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      if (isSignedIn && accountUser?.role === 'dealer') {
                        setView('create');
                      } else {
                        openAuthModal('signup', 'dealer');
                      }
                    }}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Become a Dealer
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleContactScroll}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-3">Legal</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Privacy Policy: In-app data encrypted & never sold')}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => showToast('Terms: Verified CAC dealers only')}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleBrowseMarketplace}
                    className="hover:text-slate-900 cursor-pointer"
                  >
                    Report a Listing
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Karvo Automobile. All rights reserved.</p>
          <div className="flex items-center gap-4 font-medium text-slate-500">
            <span>IG</span>
            <span>X</span>
            <span>FB</span>
            <span>IN</span>
          </div>
        </div>
      </div>

      {/* Monumental Footer Brand Emblem */}
      <div
        className="max-w-7xl mx-auto px-4 pt-4 pb-12 md:pb-2 select-none overflow-hidden flex justify-center"
        aria-hidden="true"
      >
        <KarvoLogo size="watermark" tone="muted" animated={false} />
      </div>
    </footer>
  );
}

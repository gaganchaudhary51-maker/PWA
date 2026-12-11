import React from 'react';
import { Home, Package, Sparkles, FileText, ShoppingBag } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'home' | 'packages' | 'scanner' | 'reports' | 'cart';
  onSelectTab: (tab: 'home' | 'packages' | 'scanner' | 'reports' | 'cart') => void;
  cartCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, cartCount }) => {
  return (
    <nav
      aria-label="Mobile Primary Navigation"
      className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg"
    >
      <div className="grid grid-cols-5 items-center h-[60px] max-w-md mx-auto">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
            activeTab === 'home' ? 'text-[#0F3D6E] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('packages')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
            activeTab === 'packages'
              ? 'text-[#0F3D6E] font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Checkups</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('scanner')}
          className="flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors relative"
        >
          <div className="w-9 h-9 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-md -mt-3 border-2 border-white">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-semibold text-orange-600 whitespace-nowrap">
            AI Scan
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('reports')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
            activeTab === 'reports'
              ? 'text-[#0F3D6E] font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Reports</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('cart')}
          className={`flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors relative ${
            activeTab === 'cart' ? 'text-[#0F3D6E] font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-orange-600 text-white text-[9px] font-extrabold flex items-center justify-center font-mono tabular-nums">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">Cart</span>
        </button>
      </div>
    </nav>
  );
};

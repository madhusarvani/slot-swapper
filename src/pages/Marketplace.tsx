import React from 'react';
import SwapMarketplace from '../components/SwapMarketplace';

const Marketplace: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-10 left-10 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float"></div>
        <div className="absolute top-10 right-10 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-2000"></div>
        <div className="absolute bottom-10 left-1/2 w-80 h-80 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-4000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-block relative mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-3xl flex items-center justify-center mx-auto shadow-2xl animate-bounce">
              <span className="text-3xl">🛍️</span>
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-xs">🔥</span>
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-green-600 via-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Slot Marketplace
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Discover amazing time slots waiting to be swapped! ✨ Find the perfect match for your schedule.
          </p>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-4 border border-white/50 shadow-lg text-center">
            <div className="text-2xl mb-2">🎯</div>
            <div className="text-sm text-gray-600">Available Now</div>
            <div className="text-xl font-black text-gray-800">Hot Deals</div>
          </div>
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-4 border border-white/50 shadow-lg text-center">
            <div className="text-2xl mb-2">⚡</div>
            <div className="text-sm text-gray-600">Quick Swaps</div>
            <div className="text-xl font-black text-gray-800">Instant Match</div>
          </div>
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-4 border border-white/50 shadow-lg text-center">
            <div className="text-2xl mb-2">🌟</div>
            <div className="text-sm text-gray-600">Premium Slots</div>
            <div className="text-xl font-black text-gray-800">Top Quality</div>
          </div>
        </div>

        {/* Marketplace Content */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-8 border border-white/50 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">🔍</span>
              </div>
              <div>
                <h2 className="text-3xl font-black text-gray-800">Browse Slots</h2>
                <p className="text-gray-600">Find the perfect time slot to swap with! 🎪</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Live Updates</div>
              <div className="text-lg font-semibold text-green-600 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Active Now
              </div>
            </div>
          </div>

          <SwapMarketplace />
        </div>

        {/* Tips Section */}
        <div className="mt-8 bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-2xl p-6 border border-green-200/30">
          <div className="flex items-center gap-4">
            <div className="text-3xl">💡</div>
            <div>
              <h3 className="font-black text-gray-800 mb-1">Pro Tip!</h3>
              <p className="text-gray-600">
                The early bird gets the worm! Check back often for new slot listings. 🐦
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Marketplace;
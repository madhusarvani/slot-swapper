import React from 'react';
import SwapRequests from '../components/SwapRequests';

const Requests: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-50 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float"></div>
        <div className="absolute top-20 right-10 w-72 h-72 bg-red-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-4000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-block relative mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-orange-500 to-red-500 rounded-3xl flex items-center justify-center mx-auto shadow-2xl animate-bounce">
              <span className="text-3xl">🔄</span>
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-xs">❗</span>
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 bg-clip-text text-transparent mb-4">
            Swap Requests
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Manage your swap negotiations! ⚡ Review incoming offers and track your outgoing requests.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-6 border border-white/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <span className="text-xl">📥</span>
                </div>
                <div>
                  <div className="text-2xl font-black text-gray-800">Incoming</div>
                  <div className="text-blue-600 font-semibold">Waiting Review</div>
                </div>
              </div>
              <div className="text-3xl font-black text-blue-500">?</div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl p-6 border border-white/50 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                  <span className="text-xl">📤</span>
                </div>
                <div>
                  <div className="text-2xl font-black text-gray-800">Outgoing</div>
                  <div className="text-purple-600 font-semibold">Pending Response</div>
                </div>
              </div>
              <div className="text-3xl font-black text-purple-500">?</div>
            </div>
          </div>
        </div>

        {/* Requests Content */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-8 border border-white/50 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">⚖️</span>
              </div>
              <div>
                <h2 className="text-3xl font-black text-gray-800">Swap Negotiations</h2>
                <p className="text-gray-600">Review and manage all your swap requests! 🎯</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Active Requests</div>
              <div className="text-lg font-semibold text-orange-600 flex items-center gap-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                Real-time Updates
              </div>
            </div>
          </div>

          <SwapRequests />
        </div>

        {/* Action Tips */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-2xl p-6 border border-blue-200/30">
            <div className="flex items-center gap-4">
              <div className="text-3xl">🚀</div>
              <div>
                <h3 className="font-black text-gray-800 mb-1">Quick Actions</h3>
                <p className="text-gray-600">
                  Respond to requests within 24 hours for best results! ⏰
                </p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-2xl p-6 border border-green-200/30">
            <div className="flex items-center gap-4">
              <div className="text-3xl">💎</div>
              <div>
                <h3 className="font-black text-gray-800 mb-1">Pro Strategy</h3>
                <p className="text-gray-600">
                  Be flexible with your offers to increase swap success! 🤝
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Requests;
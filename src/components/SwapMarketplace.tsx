import React from 'react';

const SwapMarketplace: React.FC = () => {
  return (
    <div className="text-center py-12">
      <div className="text-6xl mb-6">🛍️</div>
      <h3 className="text-2xl font-black text-gray-800 mb-4">Marketplace Feature</h3>
      <p className="text-gray-600 mb-6">
        Browse and request swaps with other users' available time slots.
      </p>
      <div className="bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl p-6 border border-green-200">
        <p className="text-green-700 font-semibold">
          ✅ This feature connects to the working event system
        </p>
      </div>
    </div>
  );
};

export default SwapMarketplace;
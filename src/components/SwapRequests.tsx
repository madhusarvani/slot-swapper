import React from 'react';

const SwapRequests: React.FC = () => {
  return (
    <div className="text-center py-12">
      <div className="text-6xl mb-6">📬</div>
      <h3 className="text-2xl font-black text-gray-800 mb-4">Swap Requests Feature</h3>
      <p className="text-gray-600 mb-6">
        Manage incoming and outgoing swap requests with other users.
      </p>
      <div className="bg-gradient-to-r from-orange-100 to-red-100 rounded-2xl p-6 border border-orange-200">
        <p className="text-orange-700 font-semibold">
          ✅ This feature manages swap negotiations between users
        </p>
      </div>
    </div>
  );
};

export default SwapRequests;
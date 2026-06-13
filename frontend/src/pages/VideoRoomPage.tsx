import React from 'react';

export function VideoRoomPage() {
  return (
    <div className="min-h-screen bg-black">
      <div className="flex h-screen">
        {/* Remote Video */}
        <div className="flex-1 flex items-center justify-center bg-gray-900">
          <div className="w-full h-full bg-gray-800 flex items-center justify-center">
            <div className="text-center">
              <div className="w-32 h-32 bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                <span className="text-4xl">📹</span>
              </div>
              <p className="text-gray-300">Remote Video Stream</p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-gray-900 p-6 flex flex-col justify-between min-w-80">
          <div>
            <h2 className="text-white text-xl font-bold mb-6">Call Controls</h2>
            <div className="space-y-4">
              <button className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 transition font-semibold">
                📱 End Call
              </button>
              <button className="w-full bg-gray-700 text-white py-3 rounded-lg hover:bg-gray-600 transition font-semibold">
                🎙️ Mute Mic
              </button>
              <button className="w-full bg-gray-700 text-white py-3 rounded-lg hover:bg-gray-600 transition font-semibold">
                📹 Camera Off
              </button>
            </div>
          </div>

          {/* Local Video */}
          <div className="bg-gray-800 rounded-lg p-4">
            <div className="bg-gray-700 rounded aspect-video flex items-center justify-center mb-2">
              <span className="text-2xl">📷</span>
            </div>
            <p className="text-gray-300 text-sm text-center">Your Video</p>
          </div>
        </div>
      </div>
    </div>
  );
}

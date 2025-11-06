import React, { useState } from 'react';
import { Event } from '../types';

interface EventFormProps {
  event?: Event;
  onSubmit: (event: Omit<Event, 'id' | 'userId' | 'user'>) => Promise<void>;
  onCancel: () => void;
}

const EventForm: React.FC<EventFormProps> = ({ event, onSubmit, onCancel }) => {
  const [title, setTitle] = useState(event?.title || '');
  const [startTime, setStartTime] = useState(
    event?.startTime ? new Date(event.startTime).toISOString().slice(0, 16) : ''
  );
  const [endTime, setEndTime] = useState(
    event?.endTime ? new Date(event.endTime).toISOString().slice(0, 16) : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validate inputs
    if (!title.trim()) {
      setError('Event title is required');
      return;
    }

    if (!startTime || !endTime) {
      setError('Both start and end times are required');
      return;
    }

    // Validate times
    if (new Date(startTime) >= new Date(endTime)) {
      setError('❌ End time must be after start time!');
      return;
    }

    setLoading(true);
    try {
      await onSubmit({
        title: title.trim(),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        status: 'BUSY',
      });
      // Success - form will close automatically via parent
    } catch (err: any) {
      console.error('Event creation error:', err);
      setError(err.response?.data?.message || 'Failed to create event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Calculate duration in hours
  const calculateDuration = () => {
    if (!startTime || !endTime) return 0;
    const start = new Date(startTime);
    const end = new Date(endTime);
    return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60) * 10) / 10;
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">✨</span>
        </div>
        <h3 className="text-2xl font-black text-gray-800">
          {event ? 'Edit Event' : 'Create New Event'}
        </h3>
        <p className="text-gray-600 mt-2">
          {event ? 'Update your event details' : 'Schedule a new time slot for swapping!'}
        </p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl mb-6 animate-wiggle">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title Field */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            <span className="flex items-center gap-2">
              <span>📝</span>
              Event Title *
            </span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300 bg-white/80"
            placeholder="Enter event title (e.g., Team Meeting, Focus Time...)"
            required
          />
        </div>

        {/* Start Time Field */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            <span className="flex items-center gap-2">
              <span>🕐</span>
              Start Time *
            </span>
          </label>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300 bg-white/80"
            required
            min={new Date().toISOString().slice(0, 16)}
          />
        </div>

        {/* End Time Field */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            <span className="flex items-center gap-2">
              <span>⏰</span>
              End Time *
            </span>
          </label>
          <input
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300 bg-white/80"
            required
            min={startTime || new Date().toISOString().slice(0, 16)}
          />
        </div>

        {/* Duration Preview */}
        {(startTime && endTime) && (
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-4 border border-purple-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <span>📏</span>
                Duration:
              </span>
              <span className="text-lg font-black text-purple-600">
                {calculateDuration()} hours
              </span>
            </div>
            {calculateDuration() <= 0 && (
              <p className="text-red-500 text-xs mt-2">⚠️ End time must be after start time</p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white py-4 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
            disabled={loading}
          >
            <span>←</span>
            <span>Cancel</span>
          </button>
          <button
            type="submit"
            disabled={loading || !title.trim() || !startTime || !endTime || calculateDuration() <= 0}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-4 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Creating...</span>
              </>
            ) : (
              <>
                <span>✅</span>
                <span>{event ? 'Update Event' : 'Create Event'}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Help Text */}
      <div className="mt-6 text-center">
        <p className="text-sm text-gray-500">
          💡 Tip: After creating, you can mark events as swappable to trade with others!
        </p>
      </div>
    </div>
  );
};

export default EventForm;
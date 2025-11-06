import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Event } from '../types';
import EventList from '../components/EventList';
import EventForm from '../components/EventForm';

// Simple event storage
const useEventStorage = () => {
  const getEvents = () => {
    try {
      const events = localStorage.getItem('demo-events');
      return events ? JSON.parse(events) : [];
    } catch {
      return [];
    }
  };

  const saveEvents = (events: any[]) => {
    localStorage.setItem('demo-events', JSON.stringify(events));
  };

  return { getEvents, saveEvents };
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [createEventError, setCreateEventError] = useState('');
  const { getEvents, saveEvents } = useEventStorage();

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const loadedEvents = getEvents();
      
      // If no events, create sample data
      if (loadedEvents.length === 0) {
        const sampleEvents = [
          {
            id: '1',
            title: 'Team Meeting',
            startTime: new Date(Date.now() + 86400000).toISOString(),
            endTime: new Date(Date.now() + 90000000).toISOString(),
            status: 'BUSY',
            userId: '1',
            user: { id: '1', name: 'John Doe' }
          },
          {
            id: '2', 
            title: 'Focus Time',
            startTime: new Date(Date.now() + 172800000).toISOString(),
            endTime: new Date(Date.now() + 176400000).toISOString(),
            status: 'SWAPPABLE',
            userId: '1',
            user: { id: '1', name: 'John Doe' }
          }
        ];
        setEvents(sampleEvents);
        saveEvents(sampleEvents);
      } else {
        setEvents(loadedEvents);
      }
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (eventData: Omit<Event, 'id' | 'userId' | 'user'>) => {
    try {
      const userData = localStorage.getItem('user');
      if (!userData) throw new Error('Please log in first');

      const user = JSON.parse(userData);
      const newEvent = {
        id: Date.now().toString(),
        ...eventData,
        userId: user.id,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      };

      const updatedEvents = [...events, newEvent];
      setEvents(updatedEvents);
      saveEvents(updatedEvents);
      
      setShowEventForm(false);
      setCreateEventError('');
      
    } catch (error: any) {
      setCreateEventError(error.message);
      throw error;
    }
  };

  const handleEventsChange = () => {
    loadEvents();
  };

  // Stats calculations
  const totalEvents = events.length;
  const swappableEvents = events.filter(e => e.status === 'SWAPPABLE').length;
  const pendingSwaps = events.filter(e => e.status === 'SWAP_PENDING').length;
  const busyEvents = events.filter(e => e.status === 'BUSY').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading your magical calendar... ✨</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float"></div>
        <div className="absolute top-20 right-10 w-72 h-72 bg-yellow-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-float animation-delay-4000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Welcome Header with Magic */}
        <div className="text-center mb-12 animate-slide-up">
          <div className="inline-block relative">
            <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl animate-bounce">
              <span className="text-4xl">👑</span>
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-pulse">
              <span className="text-sm">⭐</span>
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent mb-4">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Ready to work some scheduling magic? ✨ Let's make your calendar sparkle and swap like a pro! 
          </p>
        </div>

        {/* Quick Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 border border-white/50 shadow-2xl hover:shadow-3xl transition-all duration-500 hover:scale-105 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <span className="text-2xl">📊</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-gray-800">{totalEvents}</div>
                <div className="text-blue-600 font-semibold">Total</div>
              </div>
            </div>
            <div className="text-gray-600 font-medium">Events Scheduled</div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 border border-white/50 shadow-2xl hover:shadow-3xl transition-all duration-500 hover:scale-105 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <span className="text-2xl">🔄</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-gray-800">{swappableEvents}</div>
                <div className="text-green-600 font-semibold">Ready</div>
              </div>
            </div>
            <div className="text-gray-600 font-medium">Swappable Slots</div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 border border-white/50 shadow-2xl hover:shadow-3xl transition-all duration-500 hover:scale-105 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <span className="text-2xl">⏳</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-gray-800">{pendingSwaps}</div>
                <div className="text-orange-600 font-semibold">Active</div>
              </div>
            </div>
            <div className="text-gray-600 font-medium">Pending Swaps</div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 border border-white/50 shadow-2xl hover:shadow-3xl transition-all duration-500 hover:scale-105 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <span className="text-2xl">🔒</span>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-gray-800">{busyEvents}</div>
                <div className="text-purple-600 font-semibold">Fixed</div>
              </div>
            </div>
            <div className="text-gray-600 font-medium">Busy Events</div>
          </div>
        </div>

        {/* Action Section */}
        <div className="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-blue-500/10 rounded-3xl p-8 mb-12 border border-white/30 backdrop-blur-sm">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="text-center lg:text-left">
              <h2 className="text-3xl font-black text-gray-800 mb-2">Ready to Create Magic? 🎪</h2>
              <p className="text-gray-600 text-lg">Add new events and watch your scheduling powers grow!</p>
            </div>
            <button
              onClick={() => setShowEventForm(true)}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-black text-lg px-8 py-4 rounded-2xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 flex items-center gap-3 group"
            >
              <span className="text-2xl group-hover:scale-110 transition-transform">✨</span>
              <span>Create New Event</span>
              <span className="text-xl group-hover:animate-bounce">🚀</span>
            </button>
          </div>
        </div>

        {/* Events Section */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-8 border border-white/50 shadow-2xl">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center">
                <span className="text-2xl">🎪</span>
              </div>
              <div>
                <h2 className="text-3xl font-black text-gray-800">Your Events</h2>
                <p className="text-gray-600">Manage your schedule like a boss! 💪</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Last updated</div>
              <div className="text-lg font-semibold text-gray-700">Just now 🕒</div>
            </div>
          </div>

          {createEventError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl mb-6 animate-wiggle">
              ⚠️ {createEventError}
            </div>
          )}

          <EventList events={events} onEventsChange={handleEventsChange} />
        </div>

        {/* Motivational Footer */}
        <div className="text-center mt-12 animate-pulse">
          <div className="inline-flex items-center gap-3 bg-white/60 backdrop-blur-sm rounded-full px-6 py-3 border border-white/30">
            <span className="text-2xl">🌟</span>
            <span className="text-gray-700 font-semibold">You're doing amazing! Keep swapping those slots!</span>
            <span className="text-2xl">🎯</span>
          </div>
        </div>
      </div>

      {/* Event Form Modal */}
      {showEventForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-gradient-to-br from-white to-gray-50 rounded-3xl shadow-2xl max-w-md w-full mx-auto border border-white/50 animate-slide-up">
            <div className="relative">
              {/* Decorative top bar */}
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-t-3xl p-4 text-center">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-2">
                  <span className="text-2xl">✨</span>
                </div>
                <h3 className="text-xl font-black text-white">
                  Create New Event
                </h3>
              </div>
              
              <EventForm
                onSubmit={handleCreateEvent}
                onCancel={() => {
                  setShowEventForm(false);
                  setCreateEventError('');
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
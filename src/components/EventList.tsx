import React from 'react';
import { Event } from '../types';

interface EventListProps {
  events: Event[];
  onEventsChange: () => void;
}

const EventList: React.FC<EventListProps> = ({ events, onEventsChange }) => {
  const handleMakeSwappable = async (eventId: string) => {
    try {
      // Get events from localStorage
      const eventsData = localStorage.getItem('demo-events');
      if (!eventsData) return;
      
      const allEvents = JSON.parse(eventsData);
      
      // Update the event status
      const updatedEvents = allEvents.map((event: any) =>
        event.id === eventId ? { ...event, status: 'SWAPPABLE' } : event
      );
      
      // Save back to localStorage
      localStorage.setItem('demo-events', JSON.stringify(updatedEvents));
      
      // Refresh the events list
      onEventsChange();
      
      console.log('✅ Event marked as swappable');
    } catch (error) {
      console.error('Failed to make event swappable:', error);
      alert('Failed to make event swappable');
    }
  };

  const handleMakeBusy = async (eventId: string) => {
    try {
      // Get events from localStorage
      const eventsData = localStorage.getItem('demo-events');
      if (!eventsData) return;
      
      const allEvents = JSON.parse(eventsData);
      
      // Update the event status
      const updatedEvents = allEvents.map((event: any) =>
        event.id === eventId ? { ...event, status: 'BUSY' } : event
      );
      
      // Save back to localStorage
      localStorage.setItem('demo-events', JSON.stringify(updatedEvents));
      
      // Refresh the events list
      onEventsChange();
      
      console.log('✅ Event marked as busy');
    } catch (error) {
      console.error('Failed to make event busy:', error);
      alert('Failed to make event busy');
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'BUSY': return 'bg-red-500';
      case 'SWAPPABLE': return 'bg-green-500';
      case 'SWAP_PENDING': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'BUSY': return 'Busy 🔴';
      case 'SWAPPABLE': return 'Swappable 🟢';
      case 'SWAP_PENDING': return 'Swap Pending 🟡';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      {events.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📅</div>
          <h3 className="text-2xl font-black text-gray-800 mb-4">No Events Yet</h3>
          <p className="text-gray-600">Create your first event to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <div key={event.id} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-lg hover:shadow-xl transition-all duration-300 group">
              <div className="flex justify-between items-start mb-4">
                <h4 className="font-black text-gray-800 text-lg group-hover:text-purple-600 transition-colors">
                  {event.title}
                </h4>
                <span className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${getStatusColor(event.status)}`}>
                  {getStatusText(event.status)}
                </span>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-gray-600">
                  <span className="text-lg">🕐</span>
                  <div>
                    <div className="font-semibold">Start</div>
                    <div className="text-sm">{formatDateTime(event.startTime)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-gray-600">
                  <span className="text-lg">⏰</span>
                  <div>
                    <div className="font-semibold">End</div>
                    <div className="text-sm">{formatDateTime(event.endTime)}</div>
                  </div>
                </div>
              </div>
              
              <div className="event-actions">
                {event.status === 'BUSY' && (
                  <button 
                    onClick={() => handleMakeSwappable(event.id)}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
                  >
                    <span>🔄</span>
                    <span>Make Swappable</span>
                  </button>
                )}
                
                {event.status === 'SWAPPABLE' && (
                  <button 
                    onClick={() => handleMakeBusy(event.id)}
                    className="w-full bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
                  >
                    <span>🔒</span>
                    <span>Make Busy</span>
                  </button>
                )}
                
                {event.status === 'SWAP_PENDING' && (
                  <button 
                    disabled 
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white py-3 rounded-2xl font-semibold opacity-70 flex items-center justify-center gap-2"
                  >
                    <span>⏳</span>
                    <span>Swap Pending</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventList;
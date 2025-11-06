import { Response } from 'express';
import { database } from '../database/database';
import { AuthRequest } from '../middleware/auth';

// Safe user access helper function
const getUserId = (req: AuthRequest): number => {
  if (!req.user || !req.user.id) {
    throw new Error('User not authenticated');
  }
  return req.user.id;
};

// Get user's own events
export const getMyEvents = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    
    console.log('📅 Fetching events for user:', userId);

    const events = await database.query(
      `SELECT * FROM events 
       WHERE user_id = ? 
       ORDER BY start_time ASC`,
      [userId]
    ) as any[];

    const formattedEvents = events.map((event: any) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      startTime: event.start_time,
      endTime: event.end_time,
      status: event.status,
      userId: event.user_id,
      createdAt: event.created_at,
      updatedAt: event.updated_at
    }));

    console.log(`📊 Found ${formattedEvents.length} events`);
    res.json(formattedEvents);
  } catch (error: any) {
    console.error('❌ GET MY EVENTS ERROR:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Failed to fetch events' });
  }
};

// Create a new event
export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { title, description, startTime, endTime, status = 'BUSY' } = req.body;

    console.log('➕ CREATE EVENT REQUEST:');
    console.log('User ID:', userId);
    console.log('Request body:', JSON.stringify(req.body, null, 2));

    // Validate required fields
    if (!title || !startTime || !endTime) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ 
        message: 'Title, startTime, and endTime are required' 
      });
    }

    // Validate and parse dates
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);
    
    console.log('📅 Date validation:', {
      startTime,
      endTime,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      startValid: !isNaN(startDate.getTime()),
      endValid: !isNaN(endDate.getTime())
    });

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      console.log('❌ Invalid date format');
      return res.status(400).json({ 
        message: 'Invalid date format for startTime or endTime. Use ISO format (e.g., 2024-01-15T10:00:00.000Z)' 
      });
    }

    if (startDate >= endDate) {
      console.log('❌ End time must be after start time');
      return res.status(400).json({ 
        message: 'endTime must be after startTime' 
      });
    }

    // Ensure description is null if not provided
    const descriptionValue = description || null;

    // Convert ISO dates to MySQL compatible format (remove 'Z' and milliseconds)
    const startTimeMySQL = startDate.toISOString().slice(0, 19).replace('T', ' ');
    const endTimeMySQL = endDate.toISOString().slice(0, 19).replace('T', ' ');

    console.log('💾 Final values for database:', {
      userId,
      title,
      description: descriptionValue,
      startTime: startTimeMySQL,
      endTime: endTimeMySQL,
      status
    });

    // Insert into database
    const result = await database.query(
      `INSERT INTO events (user_id, title, description, start_time, end_time, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, title, descriptionValue, startTimeMySQL, endTimeMySQL, status]
    ) as any;

    console.log('✅ Database insert successful, ID:', result.insertId);

    // Get the created event
    const events = await database.query(
      'SELECT * FROM events WHERE id = ?',
      [result.insertId]
    ) as any[];

    if (events.length === 0) {
      console.log('❌ Failed to retrieve created event');
      return res.status(500).json({ message: 'Event created but failed to retrieve details' });
    }

    const event = events[0];
    const formattedEvent = {
      id: event.id,
      title: event.title,
      description: event.description,
      startTime: event.start_time,
      endTime: event.end_time,
      status: event.status,
      userId: event.user_id,
      createdAt: event.created_at,
      updatedAt: event.updated_at
    };

    console.log('🎉 Event created successfully:', formattedEvent);
    res.status(201).json({
      message: 'Event created successfully',
      event: formattedEvent
    });

  } catch (error: any) {
    console.error('❌ CREATE EVENT ERROR:');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ 
      message: 'Failed to create event',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
};

// Update an event (to change status between BUSY/SWAPPABLE)
export const updateEvent = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { eventId } = req.params;
    const { title, description, startTime, endTime, status } = req.body;

    console.log('✏️ Updating event:', { userId, eventId, updates: req.body });

    // Validate event ID
    const id = parseInt(eventId);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    // Check if event exists and belongs to user
    const existingEvents = await database.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [id, userId]
    ) as any[];

    if (existingEvents.length === 0) {
      return res.status(404).json({ 
        message: 'Event not found or not authorized to update' 
      });
    }

    const existingEvent = existingEvents[0];

    // Convert undefined description to null
    const descriptionValue = description !== undefined ? (description || null) : undefined;

    // Convert dates to MySQL format if provided
    let startTimeMySQL = startTime;
    let endTimeMySQL = endTime;
    
    if (startTime !== undefined) {
      const startDate = new Date(startTime);
      startTimeMySQL = startDate.toISOString().slice(0, 19).replace('T', ' ');
    }
    
    if (endTime !== undefined) {
      const endDate = new Date(endTime);
      endTimeMySQL = endDate.toISOString().slice(0, 19).replace('T', ' ');
    }

    // Build update query dynamically
    const updateFields: string[] = [];
    const updateValues: any[] = [];

    if (title !== undefined) {
      updateFields.push('title = ?');
      updateValues.push(title);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(descriptionValue);
    }
    if (startTime !== undefined) {
      updateFields.push('start_time = ?');
      updateValues.push(startTimeMySQL);
    }
    if (endTime !== undefined) {
      updateFields.push('end_time = ?');
      updateValues.push(endTimeMySQL);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ 
        message: 'No fields to update' 
      });
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(id, userId);

    await database.query(
      `UPDATE events SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    // Get the updated event
    const updatedEvents = await database.query(
      'SELECT * FROM events WHERE id = ?',
      [id]
    ) as any[];

    const updatedEvent = updatedEvents[0];
    const formattedEvent = {
      id: updatedEvent.id,
      title: updatedEvent.title,
      description: updatedEvent.description,
      startTime: updatedEvent.start_time,
      endTime: updatedEvent.end_time,
      status: updatedEvent.status,
      userId: updatedEvent.user_id,
      createdAt: updatedEvent.created_at,
      updatedAt: updatedEvent.updated_at
    };

    console.log('✅ Event updated successfully');
    res.json({
      message: 'Event updated successfully',
      event: formattedEvent
    });
  } catch (error: any) {
    console.error('Update event error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Failed to update event' });
  }
};

// Delete an event
export const deleteEvent = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { eventId } = req.params;

    console.log('🗑️ Deleting event:', { userId, eventId });

    // Validate event ID
    const id = parseInt(eventId);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    // Check if event exists and belongs to user
    const existingEvents = await database.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [id, userId]
    ) as any[];

    if (existingEvents.length === 0) {
      return res.status(404).json({ 
        message: 'Event not found or not authorized to delete' 
      });
    }

    // Delete the event
    await database.query(
      'DELETE FROM events WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    console.log('✅ Event deleted successfully');
    res.json({ 
      message: 'Event deleted successfully' 
    });
  } catch (error: any) {
    console.error('Delete event error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Failed to delete event' });
  }
};

// Get all swappable slots from other users
export const getSwappableSlots = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    
    console.log('🔍 Fetching swappable slots for user:', userId);

    const slots = await database.query(
      `SELECT e.*, u.name as user_name, u.email as user_email 
       FROM events e 
       LEFT JOIN users u ON e.user_id = u.id 
       WHERE e.status = 'SWAPPABLE' 
       AND e.user_id != ? 
       AND e.start_time > NOW()
       ORDER BY e.start_time ASC`,
      [userId]
    ) as any[];

    const formattedSlots = slots.map((slot: any) => ({
      id: slot.id,
      title: slot.title,
      description: slot.description,
      startTime: slot.start_time,
      endTime: slot.end_time,
      status: slot.status,
      userId: slot.user_id,
      user: {
        id: slot.user_id,
        name: slot.user_name,
        email: slot.user_email
      }
    }));

    console.log(`📊 Found ${formattedSlots.length} swappable slots`);
    res.json(formattedSlots);
  } catch (error: any) {
    console.error('Get swappable slots error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Request a swap (FIXED VERSION - Can swap with other users)
export const requestSwap = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { requestedSlotId, offeredSlotId } = req.body;

    console.log('🔄 === SWAP REQUEST START ===');
    console.log('🔄 User ID:', userId);
    console.log('🔄 Requested Slot ID (the one you want):', requestedSlotId);
    console.log('🔄 Offered Slot ID (your slot to trade):', offeredSlotId);

    // Validate input
    if (!requestedSlotId || !offeredSlotId) {
      return res.status(400).json({ 
        message: 'Both requested slot ID and offered slot ID are required' 
      });
    }

    // Convert to numbers to ensure proper comparison
    const requestedId = parseInt(requestedSlotId);
    const offeredId = parseInt(offeredSlotId);

    console.log('🔄 Parsed IDs:', { requestedId, offeredId });

    // Check if requested slot exists and is swappable AND belongs to someone else
    const requestedSlots = await database.query(
      `SELECT e.*, u.name as owner_name, u.email as owner_email
       FROM events e
       LEFT JOIN users u ON e.user_id = u.id
       WHERE e.id = ? AND e.status = 'SWAPPABLE' AND e.user_id != ?`,
      [requestedId, userId]  // IMPORTANT: This ensures you can only swap with other users
    ) as any[];

    if (requestedSlots.length === 0) {
      console.log('❌ Requested slot not available');
      return res.status(400).json({
        error: 'Swap not possible',
        message: 'This swap cannot be completed. Possible reasons: the slot is already taken, it belongs to you, or it\'s no longer available.'
      });
    }

    const requestedSlot = requestedSlots[0];
    console.log('✅ Requested slot found:', requestedSlot.title, 'owned by:', requestedSlot.owner_name);

    // Check if offered slot exists and belongs to requester and is swappable
    const offeredSlots = await database.query(
      `SELECT * FROM events 
       WHERE id = ? AND user_id = ? AND status = 'SWAPPABLE'`,
      [offeredId, userId]
    ) as any[];

    if (offeredSlots.length === 0) {
      console.log('❌ Offered slot not available');
      return res.status(404).json({ 
        message: 'Offered slot not found or not available for swapping' 
      });
    }

    const offeredSlot = offeredSlots[0];
    console.log('✅ Offered slot found:', offeredSlot.title);

    // Check for existing pending swap requests between these slots
    const existingRequests = await database.query(
      `SELECT id FROM swap_requests 
       WHERE ((requested_event_id = ? AND offered_event_id = ?)
          OR (requested_event_id = ? AND offered_event_id = ?))
       AND status = 'PENDING'`,
      [requestedId, offeredId, offeredId, requestedId]
    ) as any[];

    if (existingRequests.length > 0) {
      console.log('❌ Existing swap request found');
      return res.status(409).json({ 
        message: 'Swap request already exists between these slots' 
      });
    }

    // Create swap request
    const result = await database.query(
      'INSERT INTO swap_requests (requester_id, requested_event_id, offered_event_id, status) VALUES (?, ?, ?, ?)',
      [userId, requestedId, offeredId, 'PENDING']
    ) as any;

    console.log('✅ Swap request created with ID:', result.insertId);

    // Update both events to SWAP_PENDING status
    await database.query(
      'UPDATE events SET status = ? WHERE id IN (?, ?)',
      ['SWAP_PENDING', requestedId, offeredId]
    );

    console.log('✅ Both events updated to SWAP_PENDING');

    // Get the complete swap request details
    const swapRequests = await database.query(
      `SELECT 
        sr.*,
        requester.name as requester_name,
        requester.email as requester_email,
        offered_event.title as offered_slot_title,
        offered_event.start_time as offered_slot_start,
        offered_event.end_time as offered_slot_end,
        target_user.name as target_user_name,
        target_user.email as target_user_email,
        requested_event.title as requested_slot_title,
        requested_event.start_time as requested_slot_start,
        requested_event.end_time as requested_slot_end
       FROM swap_requests sr
       LEFT JOIN users requester ON sr.requester_id = requester.id
       LEFT JOIN events offered_event ON sr.offered_event_id = offered_event.id
       LEFT JOIN events requested_event ON sr.requested_event_id = requested_event.id
       LEFT JOIN users target_user ON requested_event.user_id = target_user.id
       WHERE sr.id = ?`,
      [result.insertId]
    ) as any[];

    const swapRequest = swapRequests[0];

    const formattedRequest = {
      id: swapRequest.id,
      status: swapRequest.status,
      createdAt: swapRequest.created_at,
      offeredSlot: {
        id: offeredId,
        title: swapRequest.offered_slot_title,
        startTime: swapRequest.offered_slot_start,
        endTime: swapRequest.offered_slot_end
      },
      requestedSlot: {
        id: requestedId,
        title: swapRequest.requested_slot_title,
        startTime: swapRequest.requested_slot_start,
        endTime: swapRequest.requested_slot_end
      },
      targetUser: {
        name: swapRequest.target_user_name,
        email: swapRequest.target_user_email
      }
    };

    console.log('🔄 === SWAP REQUEST COMPLETED ===');
    res.status(201).json({
      message: 'Swap request sent successfully',
      swapRequest: formattedRequest
    });
  } catch (error: any) {
    console.error('❌ REQUEST SWAP ERROR:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get incoming swap requests (requests sent to me)
export const getIncomingRequests = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);

    console.log('📨 Fetching incoming swap requests for user:', userId);

    const requests = await database.query(
      `SELECT 
        sr.id, sr.status, sr.created_at, sr.updated_at,
        requester.name as requester_name,
        requester.email as requester_email,
        offered_event.title as offered_slot_title,
        offered_event.start_time as offered_slot_start,
        offered_event.end_time as offered_slot_end,
        requested_event.title as requested_slot_title,
        requested_event.start_time as requested_slot_start,
        requested_event.end_time as requested_slot_end,
        requested_event.id as requested_slot_id,
        offered_event.id as offered_slot_id,
        requester.id as requester_id
       FROM swap_requests sr
       LEFT JOIN users requester ON sr.requester_id = requester.id
       LEFT JOIN events offered_event ON sr.offered_event_id = offered_event.id
       LEFT JOIN events requested_event ON sr.requested_event_id = requested_event.id
       WHERE requested_event.user_id = ? 
       AND sr.status = 'PENDING'
       ORDER BY sr.created_at DESC`,
      [userId]
    ) as any[];

    const formattedRequests = requests.map((request: any) => ({
      id: request.id,
      status: request.status,
      createdAt: request.created_at,
      updatedAt: request.updated_at,
      requester: {
        id: request.requester_id,
        name: request.requester_name,
        email: request.requester_email
      },
      offeredSlot: {
        id: request.offered_slot_id,
        title: request.offered_slot_title,
        startTime: request.offered_slot_start,
        endTime: request.offered_slot_end
      },
      requestedSlot: {
        id: request.requested_slot_id,
        title: request.requested_slot_title,
        startTime: request.requested_slot_start,
        endTime: request.requested_slot_end
      }
    }));

    console.log(`📊 Found ${formattedRequests.length} incoming requests`);
    res.json(formattedRequests);
  } catch (error: any) {
    console.error('Get incoming requests error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get outgoing swap requests (requests I sent)
export const getOutgoingRequests = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);

    console.log('📤 Fetching outgoing swap requests for user:', userId);

    const requests = await database.query(
      `SELECT 
        sr.id, sr.status, sr.created_at, sr.updated_at,
        target_user.name as target_user_name,
        target_user.email as target_user_email,
        offered_event.title as offered_slot_title,
        offered_event.start_time as offered_slot_start,
        offered_event.end_time as offered_slot_end,
        requested_event.title as requested_slot_title,
        requested_event.start_time as requested_slot_start,
        requested_event.end_time as requested_slot_end,
        requested_event.id as requested_slot_id,
        offered_event.id as offered_slot_id,
        target_user.id as target_user_id
       FROM swap_requests sr
       LEFT JOIN events requested_event ON sr.requested_event_id = requested_event.id
       LEFT JOIN users target_user ON requested_event.user_id = target_user.id
       LEFT JOIN events offered_event ON sr.offered_event_id = offered_event.id
       WHERE sr.requester_id = ?
       ORDER BY sr.created_at DESC`,
      [userId]
    ) as any[];

    const formattedRequests = requests.map((request: any) => ({
      id: request.id,
      status: request.status,
      createdAt: request.created_at,
      updatedAt: request.updated_at,
      targetUser: {
        id: request.target_user_id,
        name: request.target_user_name,
        email: request.target_user_email
      },
      offeredSlot: {
        id: request.offered_slot_id,
        title: request.offered_slot_title,
        startTime: request.offered_slot_start,
        endTime: request.offered_slot_end
      },
      requestedSlot: {
        id: request.requested_slot_id,
        title: request.requested_slot_title,
        startTime: request.requested_slot_start,
        endTime: request.requested_slot_end
      }
    }));

    console.log(`📊 Found ${formattedRequests.length} outgoing requests`);
    res.json(formattedRequests);
  } catch (error: any) {
    console.error('Get outgoing requests error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Respond to swap request (Accept/Reject the trade) - FIXED VERSION
export const respondToSwap = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { requestId } = req.params;
    const { action } = req.body; // 'accept' or 'reject'

    console.log('📝 Responding to swap request:', { userId, requestId, action });

    // Validate request ID
    const id = parseInt(requestId);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid request ID' });
    }

    if (!action || (action !== 'accept' && action !== 'reject')) {
      return res.status(400).json({ message: 'Action must be "accept" or "reject"' });
    }

    // Get swap request details with ALL necessary information
    const requests = await database.query(
      `SELECT 
        sr.*,
        requested_event.user_id as requested_event_owner_id,
        requested_event.title as requested_event_title,
        requested_event.id as requested_event_id,
        offered_event.user_id as offered_event_owner_id,
        offered_event.title as offered_event_title,
        offered_event.id as offered_event_id,
        requester.id as requester_id
       FROM swap_requests sr
       LEFT JOIN events requested_event ON sr.requested_event_id = requested_event.id
       LEFT JOIN events offered_event ON sr.offered_event_id = offered_event.id
       LEFT JOIN users requester ON sr.requester_id = requester.id
       WHERE sr.id = ?`,
      [id]
    ) as any[];

    console.log('📊 Swap request query results:', requests);

    if (requests.length === 0) {
      return res.status(404).json({ message: 'Swap request not found' });
    }

    const request = requests[0];

    // Check if current user owns the requested slot (the one being requested)
    if (request.requested_event_owner_id !== userId) {
      console.log('❌ User not authorized. Requested event owner:', request.requested_event_owner_id, 'Current user:', userId);
      return res.status(403).json({ 
        message: 'Not authorized to respond to this swap request' 
      });
    }

    // Check if swap request is still pending
    if (request.status !== 'PENDING') {
      return res.status(400).json({ 
        message: 'Swap request is no longer pending' 
      });
    }

    if (action === 'accept') {
      console.log('✅ Accepting swap request - trading slots...');
      
      try {
        // Start transaction for safety
        await database.query('START TRANSACTION');

        console.log('🔄 Swapping event owners...');
        
        // Swap the event owners - this is the actual trade
        await database.query(
          'UPDATE events SET user_id = ? WHERE id = ?',
          [request.requester_id, request.requested_event_id] // Give requested slot to requester
        );

        await database.query(
          'UPDATE events SET user_id = ? WHERE id = ?',
          [userId, request.offered_event_id] // Take offered slot for myself
        );

        // Update both events to SWAPPED status
        await database.query(
          'UPDATE events SET status = ? WHERE id IN (?, ?)',
          ['SWAPPED', request.requested_event_id, request.offered_event_id]
        );

        // Update swap request status to ACCEPTED
        await database.query(
          'UPDATE swap_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          ['ACCEPTED', id]
        );

        // Reject any other pending requests for these events
        await database.query(
          `UPDATE swap_requests SET status = 'REJECTED', updated_at = CURRENT_TIMESTAMP 
           WHERE status = 'PENDING' 
           AND (requested_event_id IN (?, ?) OR offered_event_id IN (?, ?))
           AND id != ?`,
          [request.requested_event_id, request.offered_event_id, 
           request.requested_event_id, request.offered_event_id, id]
        );

        await database.query('COMMIT');

        console.log('✅ Swap/trade accepted successfully! Slots have been exchanged.');

        res.json({ 
          message: 'Swap accepted! The time slots have been successfully traded.',
          status: 'ACCEPTED'
        });

      } catch (error: any) {
        await database.query('ROLLBACK');
        console.error('❌ Transaction error:', error);
        throw error;
      }
    } else {
      console.log('❌ Rejecting swap request...');
      
      // Update swap request status to REJECTED
      await database.query(
        'UPDATE swap_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['REJECTED', id]
      );

      // Set both events back to SWAPPABLE
      await database.query(
        'UPDATE events SET status = ? WHERE id IN (?, ?) AND status = "SWAP_PENDING"',
        ['SWAPPABLE', request.requested_event_id, request.offered_event_id]
      );

      console.log('✅ Swap rejected successfully');
      res.json({ 
        message: 'Swap request rejected',
        status: 'REJECTED'
      });
    }
  } catch (error: any) {
    console.error('Respond to swap error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
}; 
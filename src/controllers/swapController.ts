import { Response } from 'express';
import { database } from '../database/database';
import { AuthRequest } from '../middleware/auth';

// Helper function to safely get user ID
const getUserId = (req: AuthRequest): number => {
  if (!req.user || !req.user.id) {
    throw new Error('User not authenticated');
  }
  return req.user.id;
};

// Mark an event as swappable
export const markAsSwappable = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { eventId } = req.params;

    console.log('🔄 Marking event as swappable:', { userId, eventId });

    // Validate event ID
    const id = parseInt(eventId);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid event ID' });
    }

    // Check if event exists and belongs to user
    const events = await database.query(
      `SELECT id, title, start_time, status 
       FROM events 
       WHERE id = ? AND user_id = ? AND start_time > NOW()`,
      [id, userId]
    ) as any[];

    if (events.length === 0) {
      return res.status(404).json({ 
        message: 'Event not found, does not belong to you, or has already passed' 
      });
    }

    const event = events[0];

    // Update event status to SWAPPABLE
    await database.query(
      'UPDATE events SET status = ? WHERE id = ?',
      ['SWAPPABLE', id]
    );

    console.log('✅ Event marked as swappable:', event.title);
    res.json({ 
      message: 'Event marked as swappable',
      event: {
        id: event.id,
        title: event.title,
        startTime: event.start_time,
        status: 'SWAPPABLE'
      }
    });
  } catch (error: any) {
    console.error('❌ Mark as swappable error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get all swappable slots from other users
export const getSwappableSlots = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);

    console.log('🔍 Fetching swappable slots for user:', userId);

    const slots = await database.query(
      `SELECT 
        e.id, e.title, e.start_time, e.end_time, e.status,
        u.id as user_id, u.name as user_name, u.email as user_email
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
      startTime: slot.start_time,
      endTime: slot.end_time,
      status: slot.status,
      owner: {
        id: slot.user_id,
        name: slot.user_name,
        email: slot.user_email
      }
    }));

    console.log(`📊 Found ${formattedSlots.length} swappable slots`);
    res.json(formattedSlots);
  } catch (error: any) {
    console.error('❌ Get swappable slots error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get my swappable slots
export const getMySwappableSlots = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);

    console.log('🔍 Fetching my swappable slots for user:', userId);

    const slots = await database.query(
      `SELECT id, title, start_time, end_time, status
       FROM events
       WHERE user_id = ? 
       AND status IN ('SWAPPABLE', 'SWAP_PENDING')
       AND start_time > NOW()
       ORDER BY start_time ASC`,
      [userId]
    ) as any[];

    const formattedSlots = slots.map((slot: any) => ({
      id: slot.id,
      title: slot.title,
      startTime: slot.start_time,
      endTime: slot.end_time,
      status: slot.status
    }));

    console.log(`📊 Found ${formattedSlots.length} of my swappable slots`);
    res.json(formattedSlots);
  } catch (error: any) {
    console.error('❌ Get my swappable slots error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Request a swap
export const requestSwap = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { requestedSlotId, offeredSlotId } = req.body;

    console.log('🔄 Requesting swap:', {
      userId,
      requestedSlotId,
      offeredSlotId
    });

    // Validate input
    if (!requestedSlotId || !offeredSlotId) {
      return res.status(400).json({ 
        message: 'Both requested slot ID and offered slot ID are required' 
      });
    }

    // Check if requested slot exists and is swappable
    const requestedSlots = await database.query(
      `SELECT e.*, u.name as owner_name, u.email as owner_email
       FROM events e
       LEFT JOIN users u ON e.user_id = u.id
       WHERE e.id = ? AND e.status = 'SWAPPABLE' AND e.user_id != ?`,
      [requestedSlotId, userId]
    ) as any[];

    if (requestedSlots.length === 0) {
      return res.status(400).json({
        error: 'Swap not possible',
        message: 'This swap cannot be completed. Possible reasons: the slot is already taken, it belongs to you, or it\'s no longer available.'
      });
    }

    const requestedSlot = requestedSlots[0];

    // Check if offered slot exists and belongs to requester
    const offeredSlots = await database.query(
      `SELECT * FROM events 
       WHERE id = ? AND user_id = ? AND status = 'SWAPPABLE'`,
      [offeredSlotId, userId]
    ) as any[];

    if (offeredSlots.length === 0) {
      return res.status(404).json({ 
        message: 'Offered slot not found or not available for swapping' 
      });
    }

    const offeredSlot = offeredSlots[0];

    // Check for existing pending swap requests between these slots
    const existingRequests = await database.query(
      `SELECT id FROM swap_requests 
       WHERE ((requested_event_id = ? AND offered_event_id = ?)
          OR (requested_event_id = ? AND offered_event_id = ?))
       AND status = 'PENDING'`,
      [requestedSlotId, offeredSlotId, offeredSlotId, requestedSlotId]
    ) as any[];

    if (existingRequests.length > 0) {
      return res.status(409).json({ 
        message: 'Swap request already exists between these slots' 
      });
    }

    // Create swap request
    const result = await database.query(
      `INSERT INTO swap_requests 
       (requester_id, requested_event_id, offered_event_id, status) 
       VALUES (?, ?, ?, 'PENDING')`,
      [userId, requestedSlotId, offeredSlotId]
    ) as any;

    // Update both events to SWAP_PENDING status
    await database.query(
      'UPDATE events SET status = ? WHERE id IN (?, ?)',
      ['SWAP_PENDING', requestedSlotId, offeredSlotId]
    );

    console.log('✅ Swap request created with ID:', result.insertId);

    // Get the complete swap request details
    const swapRequests = await database.query(
      `SELECT 
        sr.id, sr.status, sr.created_at,
        req.name as requester_name,
        req_event.title as offered_slot_title,
        req_event.start_time as offered_slot_start,
        req_event.end_time as offered_slot_end,
        target_user.name as target_user_name,
        target_event.title as requested_slot_title,
        target_event.start_time as requested_slot_start,
        target_event.end_time as requested_slot_end
       FROM swap_requests sr
       LEFT JOIN users req ON sr.requester_id = req.id
       LEFT JOIN events req_event ON sr.offered_event_id = req_event.id
       LEFT JOIN events target_event ON sr.requested_event_id = target_event.id
       LEFT JOIN users target_user ON target_event.user_id = target_user.id
       WHERE sr.id = ?`,
      [result.insertId]
    ) as any[];

    const swapRequest = swapRequests[0];

    const formattedRequest = {
      id: swapRequest.id,
      status: swapRequest.status,
      createdAt: swapRequest.created_at,
      offeredSlot: {
        id: offeredSlotId,
        title: swapRequest.offered_slot_title,
        startTime: swapRequest.offered_slot_start,
        endTime: swapRequest.offered_slot_end
      },
      requestedSlot: {
        id: requestedSlotId,
        title: swapRequest.requested_slot_title,
        startTime: swapRequest.requested_slot_start,
        endTime: swapRequest.requested_slot_end
      },
      targetUser: {
        name: swapRequest.target_user_name
      }
    };

    res.status(201).json({
      message: 'Swap request sent successfully',
      swapRequest: formattedRequest
    });
  } catch (error: any) {
    console.error('❌ Request swap error:', error);
    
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
        sr.id, sr.status, sr.created_at,
        requester.name as requester_name,
        requester.email as requester_email,
        offered_event.title as offered_slot_title,
        offered_event.start_time as offered_slot_start,
        offered_event.end_time as offered_slot_end,
        requested_event.title as requested_slot_title,
        requested_event.start_time as requested_slot_start,
        requested_event.end_time as requested_slot_end,
        requested_event.id as requested_slot_id,
        offered_event.id as offered_slot_id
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
      requester: {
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
    console.error('❌ Get incoming requests error:', error);
    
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
        sr.id, sr.status, sr.created_at,
        target_user.name as target_user_name,
        target_user.email as target_user_email,
        offered_event.title as offered_slot_title,
        offered_event.start_time as offered_slot_start,
        offered_event.end_time as offered_slot_end,
        requested_event.title as requested_slot_title,
        requested_event.start_time as requested_slot_start,
        requested_event.end_time as requested_slot_end,
        requested_event.id as requested_slot_id,
        offered_event.id as offered_slot_id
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
      targetUser: {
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
    console.error('❌ Get outgoing requests error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Respond to swap request (Accept/Reject) - FIXED VERSION
export const respondToSwap = async (req: AuthRequest, res: Response) => {
  try {
    const userId = getUserId(req);
    const { requestId } = req.params;
    const { action } = req.body; // CHANGED: accepted -> action

    console.log('📝 Responding to swap request:', {
      userId,
      requestId,
      action
    });

    // Validate request ID
    const id = parseInt(requestId);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid request ID' });
    }

    // Validate action
    if (!action || (action !== 'accept' && action !== 'reject')) {
      return res.status(400).json({ message: 'Action must be "accept" or "reject"' });
    }

    // Get swap request details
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

    if (requests.length === 0) {
      return res.status(404).json({ message: 'Swap request not found' });
    }

    const request = requests[0];

    // Check if current user owns the requested slot
    if (request.requested_event_owner_id !== userId) {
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
      // ACCEPT THE SWAP
      await database.query('START TRANSACTION');

      try {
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
          'UPDATE swap_requests SET status = ? WHERE id = ?',
          ['ACCEPTED', id]
        );

        // Reject any other pending requests for these events
        await database.query(
          `UPDATE swap_requests SET status = 'REJECTED' 
           WHERE status = 'PENDING' 
           AND (requested_event_id IN (?, ?) OR offered_event_id IN (?, ?))
           AND id != ?`,
          [request.requested_event_id, request.offered_event_id, 
           request.requested_event_id, request.offered_event_id, id]
        );

        await database.query('COMMIT');

        console.log('✅ Swap accepted successfully! Slots have been exchanged.');

        res.json({ 
          message: 'Swap accepted! The time slots have been successfully traded.',
          status: 'ACCEPTED'
        });

      } catch (error) {
        await database.query('ROLLBACK');
        throw error;
      }
    } else {
      // REJECT THE SWAP
      // Update swap request status to REJECTED
      await database.query(
        'UPDATE swap_requests SET status = ? WHERE id = ?',
        ['REJECTED', id]
      );

      // Set both events back to SWAPPABLE
      await database.query(
        'UPDATE events SET status = ? WHERE id IN (?, ?) AND status = "SWAP_PENDING"',
        ['SWAPPABLE', request.requested_event_id, request.offered_event_id]
      );

      console.log('❌ Swap rejected');

      res.json({ 
        message: 'Swap request rejected',
        status: 'REJECTED'
      });
    }
  } catch (error: any) {
    console.error('❌ Respond to swap error:', error);
    
    if (error.message === 'User not authenticated') {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
};
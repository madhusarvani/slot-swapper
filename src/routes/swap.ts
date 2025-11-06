import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  markAsSwappable,
  getSwappableSlots,
  getMySwappableSlots,
  requestSwap,
  getIncomingRequests,
  getOutgoingRequests,
  respondToSwap
} from '../controllers/swapController';

const router = Router();

router.use(authenticateToken);

// Mark event as swappable
router.patch('/events/:eventId/mark-swappable', markAsSwappable);

// Get slots
router.get('/slots/available', getSwappableSlots);
router.get('/slots/my-swappable', getMySwappableSlots);

// Swap requests
router.post('/requests', requestSwap);
router.get('/requests/incoming', getIncomingRequests);
router.get('/requests/outgoing', getOutgoingRequests);
router.patch('/requests/:requestId/respond', respondToSwap);

export default router;
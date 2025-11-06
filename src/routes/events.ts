import express from 'express';
import { 
  getMyEvents, 
  createEvent, 
  updateEvent, 
  deleteEvent 
} from '../controllers/eventController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// Debug middleware to see if routes are hit
router.use((req, res, next) => {
  console.log('🟢 EVENTS ROUTE:', req.method, req.originalUrl);
  console.log('🟢 Request body:', req.body);
  next();
});

// Apply authentication to all routes
router.use(authenticateToken);

// Define routes
router.get('/my-events', getMyEvents);
router.post('/create', createEvent); // ✅ CHANGED TO '/create'
router.put('/:eventId', updateEvent);
router.delete('/:eventId', deleteEvent);

export default router;
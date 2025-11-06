import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { database } from '../database/database';
import { RegisterCredentials, LoginCredentials } from '../types';
import { AuthRequest } from '../middleware/auth';

export const register = async (req: Request<{}, {}, RegisterCredentials>, res: Response) => {
  try {
    const { name, email, password } = req.body;

    console.log('👤 Registration attempt:', { name, email });

    // Check if user already exists - NO array destructuring
    const existingUsers = await database.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    ) as any[];

    console.log('🔍 Existing users check:', existingUsers);

    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    console.log('🔒 Password hashed successfully');

    // Create user - NO array destructuring
    const result = await database.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    ) as any;

    console.log('💾 Insert result:', result);

    // Get the created user using the insertId - NO array destructuring
    const users = await database.query(
      'SELECT id, name, email, created_at, updated_at FROM users WHERE id = ?',
      [result.insertId]
    ) as any[];

    console.log('👤 User query result:', users);

    if (users.length === 0) {
      throw new Error('Failed to retrieve created user');
    }

    const user = users[0];
    console.log('✅ User created successfully:', { id: user.id, name: user.name, email: user.email });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );

    console.log('🎫 JWT token generated');

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { error: (error as Error).message })
    });
  }
};

export const login = async (req: Request<{}, {}, LoginCredentials>, res: Response) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Login attempt:', { email });

    // Find user - NO array destructuring
    const users = await database.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    ) as any[];

    console.log('🔍 User query result:', users);
    console.log('🔍 User query result length:', users.length);

    // Check if user exists and we got results
    if (!users || users.length === 0) {
      console.log('❌ No user found with email:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];
    console.log('✅ User found:', { 
      id: user.id, 
      email: user.email,
      hasPassword: !!user.password 
    });

    // Check if user object has the expected properties
    if (!user || !user.id || !user.password) {
      console.log('❌ Invalid user object structure:', user);
      return res.status(500).json({ message: 'Database error - invalid user structure' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log('🔑 Password valid:', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ Invalid password for user:', user.email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email 
      },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );

    console.log('🎫 Login successful, token generated for user:', user.id);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ 
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { error: (error as Error).message })
    });
  }
};

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    // Check if user is authenticated
    if (!req.user || !req.user.id) {
      console.log('❌ User not authenticated in createEvent');
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const { title, startTime, endTime, status = 'BUSY' } = req.body;
    
    console.log('📅 Creating event for user:', req.user.id, { title, startTime, endTime, status });

    // Input validation
    if (!title?.trim()) {
      return res.status(400).json({ message: 'Event title is required' });
    }

    if (!startTime || !endTime) {
      return res.status(400).json({ message: 'Start time and end time are required' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    // Validate dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    if (start >= end) {
      return res.status(400).json({ message: 'End time must be after start time' });
    }

    // Check for overlapping events - NO array destructuring
    const overlappingEvents = await database.query(
      `SELECT id FROM events 
       WHERE user_id = ? 
       AND ((start_time BETWEEN ? AND ?) 
         OR (end_time BETWEEN ? AND ?) 
         OR (start_time <= ? AND end_time >= ?))`,
      [req.user.id, start, end, start, end, start, end]
    ) as any[];

    if (overlappingEvents.length > 0) {
      return res.status(409).json({ message: 'Event overlaps with existing event' });
    }

    // Create event - NO array destructuring
    const result = await database.query(
      'INSERT INTO events (title, start_time, end_time, status, user_id) VALUES (?, ?, ?, ?, ?)',
      [title.trim(), start, end, status, req.user.id]
    ) as any;

    console.log('✅ Event inserted with ID:', result.insertId);

    // Get the created event with user info - NO array destructuring
    const events = await database.query(
      `SELECT e.*, u.name as user_name, u.email as user_email 
       FROM events e 
       LEFT JOIN users u ON e.user_id = u.id 
       WHERE e.id = ?`,
      [result.insertId]
    ) as any[];

    if (events.length === 0) {
      throw new Error('Failed to retrieve created event');
    }

    const event = events[0];
    const formattedEvent = {
      id: event.id,
      title: event.title,
      startTime: event.start_time,
      endTime: event.end_time,
      status: event.status,
      userId: event.user_id,
      user: {
        id: event.user_id,
        name: event.user_name,
        email: event.user_email
      }
    };

    console.log('🎉 Event created successfully:', formattedEvent);
    res.status(201).json(formattedEvent);
  } catch (error) {
    console.error('❌ Create event error:', error);
    res.status(500).json({ 
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { error: (error as Error).message })
    });
  }
};
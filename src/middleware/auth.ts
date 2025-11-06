import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { database } from '../database/database';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    name: string;
    email: string;
    created_at: Date;
    updated_at: Date;
  };
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    console.log('🔐 Auth middleware - Headers:', req.headers);
    console.log('🔐 Auth middleware - Token present:', !!token);

    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ message: 'Access token required' });
    }

    console.log('🔐 Verifying token...');
    
    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    console.log('✅ Token decoded successfully:', decoded);

    if (!decoded.userId) {
      console.log('❌ No userId in token payload');
      return res.status(401).json({ message: 'Invalid token payload' });
    }

    // Get user from database to ensure they still exist
    const users = await database.query(
      'SELECT id, name, email, created_at, updated_at FROM users WHERE id = ?',
      [decoded.userId]
    ) as any[];

    console.log('🔍 User query results:', users);

    if (users.length === 0) {
      console.log('❌ User not found in database');
      return res.status(401).json({ message: 'User not found' });
    }

    // Cast req to AuthRequest and assign user
    (req as AuthRequest).user = users[0];
    console.log('✅ User authenticated successfully:', { 
      id: (req as AuthRequest).user!.id, 
      email: (req as AuthRequest).user!.email,
      name: (req as AuthRequest).user!.name 
    });
    
    next();
  } catch (error: any) {
    console.error('❌ Authentication error:');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    
    if (error.name === 'JsonWebTokenError') {
      console.log('❌ JWT Error - Invalid token');
      return res.status(403).json({ message: 'Invalid token' });
    }
    
    if (error.name === 'TokenExpiredError') {
      console.log('❌ JWT Error - Token expired');
      return res.status(403).json({ message: 'Token expired' });
    }
    
    console.error('❌ Unknown authentication error:', error);
    return res.status(500).json({ message: 'Authentication failed' });
  }
};
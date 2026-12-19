import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { createAuthToken } from '../utils/jwt.js';

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email
});

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });

  res.status(201).json({
    success: true,
    message: 'Account created',
    data: {
      user: toPublicUser(user),
      token: createAuthToken(user._id)
    }
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = user
    ? await bcrypt.compare(password, user.passwordHash)
    : false;

  if (!passwordMatches) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: toPublicUser(user),
      token: createAuthToken(user._id)
    }
  });
};

export const me = async (req, res) => {
  const user = await User.findById(req.userId);

  if (!user) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    throw error;
  }

  res.status(200).json({
    success: true,
    message: 'Current user',
    data: { user: toPublicUser(user) }
  });
};

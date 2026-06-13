import { Request, Response } from 'express';
import { User } from '../models/User';
import { signToken } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { JwtPayload, UserRole } from '../types';

function tokenPayload(user: { id: string; role: UserRole; name: string; email: string }): JwtPayload {
  return { sub: user.id, role: user.role, name: user.name, email: user.email };
}

/** POST /api/auth/register */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({ name, email, password, role });
  const token = signToken(tokenPayload({ id: user.id, role: user.role, name: user.name, email: user.email }));

  res.status(201).json({
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const valid = await user.comparePassword(password);
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  const token = signToken(tokenPayload({ id: user.id, role: user.role, name: user.name, email: user.email }));

  res.json({
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

/** GET /api/auth/me */
export const me = asyncHandler(async (req: Request, res: Response) => {
  const authed = req as Request & { user?: JwtPayload };
  if (!authed.user) throw ApiError.unauthorized();
  const user = await User.findById(authed.user.sub);
  if (!user) throw ApiError.notFound('User not found');
  res.json({ success: true, user });
});

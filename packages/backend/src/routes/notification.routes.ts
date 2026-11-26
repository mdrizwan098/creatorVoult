import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { Notification, User } from '../models';

export const notificationRouter = Router();

notificationRouter.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const notifications = await Notification.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

notificationRouter.post('/read-all', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await Notification.updateMany({ userId: req.userId, read: false }, { read: true });
    res.json({ message: 'All notifications marked as read' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export const profileRouter = Router();

profileRouter.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select('-passwordHash -twoFactorSecret');
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

profileRouter.put('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { displayName, avatarUrl } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { displayName, avatarUrl },
      { new: true }
    ).select('-passwordHash -twoFactorSecret');
    res.json(user);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


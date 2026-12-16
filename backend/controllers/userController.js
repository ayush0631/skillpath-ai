import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { isValidPassword } from '../utils/validators.js';

export const updateUserProfile = async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    user.name = req.body.name || user.name;

    const updatedUser = await user.save();

    res.json({
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        createdAt: updatedUser.createdAt
      }
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
};

export const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      res.status(400);
      throw new Error('Please provide current and new password');
  }

  if (!isValidPassword(newPassword)) {
      res.status(400);
      throw new Error('Password must be between 8 and 72 characters');
  }
  const user = await User.findById(req.user._id);

  if (user && (await user.matchPassword(currentPassword))) {
    user.password = newPassword;
    user.tokenVersion += 1;
    await user.save();
    generateToken(res, user._id, user.tokenVersion);
    res.json({ message: 'Password updated successfully' });
  } else {
    res.status(400);
    throw new Error('Invalid current password');
  }
};

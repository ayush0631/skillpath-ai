import jwt from 'jsonwebtoken';

const isCrossSite = () => process.env.NODE_ENV === 'production';

export const cookieOptions = () => ({
  httpOnly: true,
  secure: isCrossSite(),
  sameSite: isCrossSite() ? 'none' : 'strict'
});

const generateToken = (res, userId, tokenVersion = 0) => {
  const token = jwt.sign({ userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });

  res.cookie('jwt', token, {
    ...cookieOptions(),
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
};

export default generateToken;

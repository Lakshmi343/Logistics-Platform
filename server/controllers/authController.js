const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '1h'
  });
};

const signRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'
  });
};

const createSendToken = (user, statusCode, res, message) => {
  const token = signToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  // Remove password from output
  user.password = undefined;
  user.refreshToken = undefined;

  res.status(statusCode).json({
    status: 'success',
    message,
    token,
    refreshToken,
    data: {
      user
    }
  });
};

exports.register = asyncHandler(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    role: req.body.role || 'Dispatcher',
    phone: req.body.phone,
    employeeId: req.body.employeeId,
    assignedHub: req.body.assignedHub,
    status: req.body.status || 'Active',
    createdBy: req.user?._id
  });

  createSendToken(newUser, 201, res, 'User registered successfully');
});

exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password!', 400));
  }

  const user = await User.findOne({ email }).select('+password').populate('assignedHub');

  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect email or password', 401));
  }

  if (user.status !== 'Active') {
    return next(new AppError('Your account is suspended or inactive. Please contact admin.', 403));
  }

  // Update Refresh Token and Last Login in DB
  const refreshToken = signRefreshToken(user._id);
  await User.findByIdAndUpdate(user._id, { 
    refreshToken,
    lastLogin: new Date()
  });

  createSendToken(user, 200, res, 'Logged in successfully');
});

exports.refreshToken = asyncHandler(async (req, res, next) => {
  const { token } = req.body;

  if (!token) return next(new AppError('No refresh token provided', 400));

  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id).select('+refreshToken');

  if (!user || user.refreshToken !== token) {
    return next(new AppError('Invalid refresh token', 401));
  }

  const newToken = signToken(user._id);
  
  res.status(200).json({
    status: 'success',
    token: newToken
  });
});

exports.logout = asyncHandler(async (req, res, next) => {
  if(req.user) {
     await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
  }
  ApiResponse.success(res, 'Logged out successfully');
});

exports.getAllUsers = asyncHandler(async (req, res, next) => {
  const users = await User.find().populate('assignedHub');
  ApiResponse.success(res, 'Users fetched successfully', users);
});

exports.deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return next(new AppError('No user found with that ID', 404));
  }
  ApiResponse.success(res, 'User deleted successfully', null);
});

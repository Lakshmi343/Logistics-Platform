const Hub = require('../models/Hub');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const AppError = require('../utils/appError');

exports.createHub = asyncHandler(async (req, res, next) => {
  const hub = await Hub.create(req.body);
  ApiResponse.created(res, 'Hub created successfully', hub);
});

exports.getAllHubs = asyncHandler(async (req, res, next) => {
  const hubs = await Hub.find();
  ApiResponse.success(res, 'Hubs fetched successfully', hubs);
});

exports.getHub = asyncHandler(async (req, res, next) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) return next(new AppError('Hub not found', 404));
  ApiResponse.success(res, 'Hub fetched successfully', hub);
});

exports.updateHub = asyncHandler(async (req, res, next) => {
  const hub = await Hub.findByIdAndUpdate(req.params.id, req.body, { new: true });
  ApiResponse.success(res, 'Hub updated successfully', hub);
});

exports.deleteHub = asyncHandler(async (req, res, next) => {
  await Hub.findByIdAndDelete(req.params.id);
  ApiResponse.success(res, 'Hub deleted successfully');
});

class ApiResponse {
  static success(res, message, data = null, statusCode = 200) {
    res.status(statusCode).json({
      status: 'success',
      message,
      data
    });
  }

  static created(res, message, data = null) {
    this.success(res, message, data, 201);
  }
}

module.exports = ApiResponse;

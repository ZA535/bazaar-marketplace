/** An error with an HTTP status and optional extra fields sent to the client (e.g. { code }). */
export class AppError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }

  static badRequest(message, extra) {
    return new AppError(message, 400, extra);
  }

  static unauthorized(message, extra) {
    return new AppError(message, 401, extra);
  }

  static forbidden(message, extra) {
    return new AppError(message, 403, extra);
  }

  static notFound(message, extra) {
    return new AppError(message, 404, extra);
  }

  static conflict(message, extra) {
    return new AppError(message, 409, extra);
  }

  static tooMany(message, extra) {
    return new AppError(message, 429, extra);
  }
}

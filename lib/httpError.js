// Throw this anywhere to answer with a specific status, e.g. new HttpError(404, "Post not found").
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

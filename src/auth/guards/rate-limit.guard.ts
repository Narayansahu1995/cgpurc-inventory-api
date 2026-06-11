import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Injectable()
export class RateLimitGuard implements CanActivate {
  // Simple in-memory storage for sliding window rate limiting
  // IP -> Array of timestamps (milliseconds)
  private ipCache = new Map<string, number[]>();

  private readonly LIMIT = 60; // Max 60 requests
  private readonly WINDOW_SIZE = 60 * 1000; // In 1 minute (60,000 ms)

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    // Resolve client IP cleanly (supporting reverse proxies like cloudflare/nginx if active)
    const ip =
      request.headers['x-forwarded-for']?.split(',')[0].trim() ||
      request.ip ||
      request.connection.remoteAddress ||
      'unknown-ip';

    const now = Date.now();
    const windowStart = now - this.WINDOW_SIZE;

    // Get current client timestamps list
    let timestamps = this.ipCache.get(ip) || [];

    // Filter out timestamps older than the sliding window boundary
    timestamps = timestamps.filter((time) => time > windowStart);
    timestamps.push(now);

    // Update in-memory cache
    this.ipCache.set(ip, timestamps);

    const count = timestamps.length;
    const remaining = Math.max(0, this.LIMIT - count);

    // Calculate when the oldest request in the window expires (reset time)
    const oldestTimestamp = timestamps[0];
    const resetTime = oldestTimestamp + this.WINDOW_SIZE;

    // Set standard Rate Limit headers in response
    response.header('X-RateLimit-Limit', String(this.LIMIT));
    response.header('X-RateLimit-Remaining', String(remaining));
    response.header('X-RateLimit-Reset', String(Math.ceil(resetTime / 1000)));

    if (count > this.LIMIT) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too many requests. Please try again in a minute.',
          error: 'Too Many Requests',
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    return true;
  }
}

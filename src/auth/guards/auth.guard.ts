import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token required.');
    }

    const token = authHeader.split(' ')[1];

    try {
      const payload = this.verifyToken(token);
      
      // Inject verified payload directly into NestJS request context
      request.user = payload;
      return true;
    } catch (error: any) {
      throw new UnauthorizedException(error.message || 'Invalid or expired token.');
    }
  }

  private verifyToken(token: string): any {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid token format.');
    }

    const [encodedHeader, encodedPayload, signature] = parts;
    const secret = process.env.JWT_SECRET || 'your_jwt_secret_here';

    // Verify signature using SHA-256 HMAC
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('hex');

    if (signature !== expectedSignature) {
      throw new Error('Invalid token signature.');
    }

    // Decode base64url payload
    const payloadStr = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const payload = JSON.parse(payloadStr);

    // Verify expiration timestamp
    if (payload.exp && Date.now() > payload.exp) {
      throw new Error('Token has expired.');
    }

    return payload;
  }
}

import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';

export type AuthUser = {
  id: string;
  email: string | null;
};

type RestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  prefer?: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly url = requiredEnv('SUPABASE_URL').replace(/\/+$/, '');
  private readonly secretKey = requiredEnv('SUPABASE_SECRET_KEY');
  private readonly publishableKey = requiredEnv('SUPABASE_PUBLISHABLE_KEY');

  async rest<T>(path: string, options: RestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {
      apikey: this.secretKey,
      Authorization: `Bearer ${this.secretKey}`,
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.prefer) {
      headers.Prefer = options.prefer;
    }

    const response = await fetch(`${this.url}/rest/v1/${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });

    if (!response.ok) {
      const detail = await response.text();
      this.logger.error(
        `Supabase REST ${options.method ?? 'GET'} ${path} failed: ${response.status} ${detail}`,
      );
      if (response.status === 401 || response.status === 403) {
        throw new ServiceUnavailableException(
          'คีย์ Supabase ฝั่ง backend ไม่ถูกต้องหรือถูกเพิกถอน',
        );
      }
      throw new BadGatewayException('เชื่อมต่อฐานข้อมูลไม่สำเร็จ');
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  async getUserFromToken(token: string): Promise<AuthUser> {
    const response = await fetch(`${this.url}/auth/v1/user`, {
      headers: {
        apikey: this.publishableKey,
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new UnauthorizedException('เซสชันไม่ถูกต้องหรือหมดอายุ');
    }

    const user = (await response.json()) as { id?: string; email?: string | null };
    if (!user.id) {
      throw new UnauthorizedException('เซสชันไม่ถูกต้องหรือหมดอายุ');
    }
    return { id: user.id, email: user.email ?? null };
  }
}

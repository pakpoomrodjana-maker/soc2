import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { ProfileRow, RequestUser } from './auth.types.js';

export type RequestWithUser = Request & { user?: RequestUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
    }

    const authUser = await this.supabase.getUserFromToken(token);
    const profiles = await this.supabase.rest<ProfileRow[]>(
      `profiles?select=id,email,full_name,role&id=eq.${encodeURIComponent(authUser.id)}&limit=1`,
    );
    const profile = profiles[0];
    if (!profile) {
      throw new ForbiddenException('ไม่พบโปรไฟล์ผู้ใช้');
    }
    if (profile.role !== 'user' && profile.role !== 'admin') {
      throw new ForbiddenException('บทบาทผู้ใช้ไม่ถูกต้อง');
    }

    request.user = {
      id: profile.id,
      email: profile.email ?? authUser.email ?? '',
      fullName: profile.full_name ?? '',
      role: profile.role,
    };
    return true;
  }
}

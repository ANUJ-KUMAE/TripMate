import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { type Request, type Response } from 'express';
import { AuthServiceService } from './auth-service.service.js';
import {
  type AuthResponseDto,
  type AuthUserDto,
  type LoginDto,
  type SelectableRoleDto,
  type SelectRoleDto,
  type SignupDto,
} from './dto/auth.dto.js';
import { clearAuthCookies, setAuthCookies } from './utils/cookie.util.js';

@Controller()
export class AuthServiceController {
  constructor(private readonly authServiceService: AuthServiceService) {}

  @Get()
  getHello(): string {
    return this.authServiceService.getHello();
  }

  @Get('health/db')
  checkDatabaseHealth(): Promise<{ status: 'ok' | 'error'; error?: string }> {
    return this.authServiceService.checkDatabaseHealth();
  }

  @Get('auth/roles')
  getSelectableRoles(): Promise<SelectableRoleDto[]> {
    return this.authServiceService.getSelectableRoles();
  }

  @Get('auth/me')
  getCurrentUser(
    @Headers('authorization') authorization?: string,
    @Req() req?: Request,
  ): Promise<AuthUserDto> {
    return this.authServiceService.getCurrentUser(
      authorization,
      req?.headers?.cookie,
    );
  }

  @Post(['auth/signup', 'auth/register'])
  async signup(
    @Body() body: SignupDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authServiceService.signup(body);
    this.attachCookies(res, result, false);
    return result;
  }

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authServiceService.login(body);
    this.attachCookies(res, result, Boolean(body.rememberMe));
    return result;
  }

  @Post('auth/select-role')
  @HttpCode(HttpStatus.OK)
  async selectRole(
    @Body() body: SelectRoleDto,
    @Headers('authorization') authorization?: string,
    @Req() req?: Request,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authServiceService.selectRole(
      body,
      authorization,
      req?.headers?.cookie,
    );
    this.attachCookies(res, result, false);
    return result;
  }

  @Post('auth/logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res?: Response): { success: boolean } {
    if (res?.clearCookie) {
      clearAuthCookies(res);
    }
    return { success: true };
  }

  private attachCookies(
    res: Response | undefined,
    result: AuthResponseDto,
    rememberMe: boolean,
  ): void {
    if (!res?.cookie) {
      return;
    }
    const { accessTtl, refreshTtl } =
      this.authServiceService.getTokenTtls(rememberMe);
    setAuthCookies(res, result.tokens, accessTtl, refreshTtl);
  }
}

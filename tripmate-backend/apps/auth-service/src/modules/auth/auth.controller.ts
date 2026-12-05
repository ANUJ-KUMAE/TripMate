import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, JwtAuthGuard } from '@app/common';
import { type Request, type Response } from 'express';
import { AuthService } from './auth.service.js';
import {
  type AuthResponseDto,
  type AuthUserDto,
  type ChangePasswordDto,
  type LoginDto,
  type RefreshTokenDto,
  type SelectableRoleDto,
  type SelectRoleDto,
  type SignupDto,
  type UpdateAuthProfileDto,
  type VerifyEmailDto,
  type VerifyPhoneDto,
} from './dto/auth.dto.js';
import { clearAuthCookies, setAuthCookies } from '../../utils/cookie.util.js';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get()
  getHello(): string {
    return this.authService.getHello();
  }

  @Get('health/db')
  checkDatabaseHealth(): Promise<{ status: 'ok' | 'error'; error?: string }> {
    return this.authService.checkDatabaseHealth();
  }

  @Get('auth/roles')
  getSelectableRoles(): Promise<SelectableRoleDto[]> {
    return this.authService.getSelectableRoles();
  }

  @Get('auth/me')
  @UseGuards(JwtAuthGuard)
  getCurrentUser(@CurrentUser('id') userId: number): Promise<AuthUserDto> {
    return this.authService.getCurrentUser(userId);
  }

  @Post(['auth/signup', 'auth/register'])
  async signup(
    @Body() body: SignupDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.signup(body);
    this.attachCookies(res, result, false);
    return result;
  }

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.login(body);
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
    const result = await this.authService.selectRole(
      body,
      authorization,
      req?.headers?.cookie,
    );
    this.attachCookies(res, result, false);
    return result;
  }

  @Post('auth/refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() body?: RefreshTokenDto,
    @Req() req?: Request,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const { rememberMe, ...result } =
      await this.authService.refreshTokens(body, req?.headers?.cookie);
    this.attachCookies(res, result, rememberMe);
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

  @Patch('auth/profile')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @CurrentUser('id') userId: number,
    @Body() body: UpdateAuthProfileDto,
  ): Promise<AuthUserDto> {
    return this.authService.updateProfile(userId, body);
  }

  @Post('auth/verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(
    @Body() body: VerifyEmailDto,
    @Headers('authorization') authorization?: string,
    @Req() req?: Request,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.verifyEmail(
      body,
      authorization,
      req?.headers?.cookie,
    );
    this.attachCookies(res, result, false);
    return result;
  }

  @Post('auth/verify-phone')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  verifyPhone(
    @CurrentUser('id') userId: number,
    @Body() body: VerifyPhoneDto,
  ): Promise<AuthUserDto> {
    return this.authService.verifyPhone(userId, body);
  }

  @Post('auth/change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  changePassword(
    @CurrentUser('id') userId: number,
    @Body() body: ChangePasswordDto,
  ): Promise<{ success: boolean }> {
    return this.authService.changePassword(userId, body);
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
      this.authService.getTokenTtls(rememberMe);
    setAuthCookies(res, result.tokens, accessTtl, refreshTtl);
  }
}

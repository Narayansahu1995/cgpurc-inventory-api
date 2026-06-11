import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './guards/auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('login')
  async login(
    @Body('username') username: string,
    @Body('password') passwordStr: string
  ) {
    return this.authService.login(username, passwordStr);
  }

  @Post('seed')
  async seed() {
    return this.authService.seedDefaultAdmin();
  }

  @Get('permissions')
  @UseGuards(AuthGuard)
  async getPermissions() {
    return this.authService.getPermissions();
  }

  @Post('permissions')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  async updatePermissions(@Body() body: any) {
    return this.authService.updatePermissions(body);
  }
}

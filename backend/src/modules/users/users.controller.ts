import { Body, Controller, Get, Patch, Delete, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Retorna o usuário autenticado' })
  me(@CurrentUser() user: any) {
    const { passwordHash: _, resetPasswordToken: __, resetPasswordExpires: ___, ...safeUser } = user;
    return safeUser;
  }

  @Patch('me')
  @ApiOperation({ summary: 'Atualizar meu perfil' })
  updateProfile(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Patch('me/avatar')
  @ApiOperation({ summary: 'Atualizar minha foto de perfil' })
  updateAvatar(@CurrentUser() user: any, @Body() dto: UpdateAvatarDto) {
    return this.usersService.updateAvatar(user.id, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Excluir minha própria conta' })
  removeSelf(@CurrentUser() user: any) {
    return this.usersService.remove(user.id);
  }
}

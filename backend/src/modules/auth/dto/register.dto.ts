import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'João Silva' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'joao@email.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: '11999999999' })
  @IsOptional()
  @IsString()
  phone?: string;

  // Contas de funcionário não são criadas pelo cadastro público: elas precisam
  // ser vinculadas a um estabelecimento pelo dono.
  @ApiPropertyOptional({ enum: [Role.CLIENT, Role.ADMIN], default: Role.CLIENT })
  @IsOptional()
  @IsIn([Role.CLIENT, Role.ADMIN], { message: 'Tipo de conta inválido. Use CLIENT ou ADMIN.' })
  role?: Role;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class ConfirmEmailDto {
  @ApiProperty({ description: 'Token recebido no link de confirmação' })
  @IsString()
  @Length(64, 64, { message: 'Link de confirmação inválido.' })
  token: string;
}

import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateServiceDto } from './create-service.dto';

/** Atualização parcial: só os campos enviados mudam. */
export class UpdateServiceDto extends PartialType(CreateServiceDto) {
  @ApiPropertyOptional({ example: false, description: 'Serviços inativos não aparecem para os clientes' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ModelsService } from './models.service';

@Module({
  imports: [ConfigModule],
  providers: [ModelsService],
  exports: [ModelsService],
})
export class ModelsModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContextService } from './context.service';
import { Context } from '../entities/context.entity';
import { Message } from '../entities/message.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Context, Message])],
  providers: [ContextService],
  exports: [ContextService],
})
export class ContextModule {}

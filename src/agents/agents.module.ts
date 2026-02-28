import { Module } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { OrchestratorService, SequentialOrchestrator, ParallelOrchestrator } from './orchestrator.service';
import { ModelsModule } from '../models/models.module';
import { MCPModule } from '../mcp/mcp.module';
import { ConversationModule } from '../conversation/conversation.module';

@Module({
  imports: [ModelsModule, MCPModule, ConversationModule],
  providers: [
    AgentsService,
    OrchestratorService,
    SequentialOrchestrator,
    ParallelOrchestrator,
  ],
  exports: [AgentsService, OrchestratorService],
})
export class AgentsModule {}

import { Injectable } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { ConversationService } from '../conversation/conversation.service';
import {
  AgentTask,
  AgentResponse,
} from '../common/interfaces/agent.interface';
import { ChatMessage } from '../common/interfaces/model.interface';

export interface OrchestrationStrategy {
  execute(
    task: AgentTask,
    agents: string[],
    context: ChatMessage[],
  ): Promise<AgentResponse[]>;
}

@Injectable()
export class SequentialOrchestrator implements OrchestrationStrategy {
  constructor(
    private agentsService: AgentsService,
    private conversationService: ConversationService,
  ) {}

  async execute(
    task: AgentTask,
    agents: string[],
    context: ChatMessage[],
  ): Promise<AgentResponse[]> {
    const results: AgentResponse[] = [];
    let currentContext = [...context];
    let currentInput = task.input;

    for (const agentId of agents) {
      const agentTask: AgentTask = {
        ...task,
        input: currentInput,
      };

      const response = await this.agentsService.processWithAgent(
        agentId,
        agentTask,
        currentContext,
      );

      results.push(response);

      // Update context with agent response
      currentContext.push({
        role: 'assistant',
        content: response.content,
      });

      // Use agent's output as input for next agent
      currentInput = response.content;
    }

    return results;
  }
}

@Injectable()
export class ParallelOrchestrator implements OrchestrationStrategy {
  constructor(private agentsService: AgentsService) {}

  async execute(
    task: AgentTask,
    agents: string[],
    context: ChatMessage[],
  ): Promise<AgentResponse[]> {
    const promises = agents.map((agentId) =>
      this.agentsService.processWithAgent(agentId, task, context),
    );
    return Promise.all(promises);
  }
}

@Injectable()
export class OrchestratorService {
  constructor(
    private agentsService: AgentsService,
    private conversationService: ConversationService,
    private sequentialOrchestrator: SequentialOrchestrator,
    private parallelOrchestrator: ParallelOrchestrator,
  ) {}

  async orchestrate(
    task: AgentTask,
    strategy: 'sequential' | 'parallel' | 'auto' = 'auto',
    agentIds?: string[],
  ): Promise<AgentResponse[]> {
    const context = await this.conversationService.getConversationContext(
      task.conversationId,
    );

    let selectedAgents: string[];
    if (agentIds && agentIds.length > 0) {
      selectedAgents = agentIds;
    } else {
      // Auto-select agents based on task
      selectedAgents = await this.autoSelectAgents(task);
    }

    if (selectedAgents.length === 0) {
      throw new Error('No suitable agents found for the task');
    }

    let orchestrator: OrchestrationStrategy;
    if (strategy === 'sequential') {
      orchestrator = this.sequentialOrchestrator;
    } else if (strategy === 'parallel') {
      orchestrator = this.parallelOrchestrator;
    } else {
      // Auto strategy: use sequential for dependent tasks, parallel for independent
      orchestrator = this.sequentialOrchestrator; // Default to sequential
    }

    return orchestrator.execute(task, selectedAgents, context);
  }

  private async autoSelectAgents(task: AgentTask): Promise<string[]> {
    const allAgents = this.agentsService.listAgents();
    const suitableAgents: string[] = [];

    for (const agent of allAgents) {
      if (agent.canHandle(task)) {
        suitableAgents.push(agent.id);
      }
    }

    return suitableAgents;
  }
}

import { Injectable } from '@nestjs/common';
import { ModelsService } from '../models/models.service';
import { MCPService } from '../mcp/mcp.service';
import { BaseAgent } from './base.agent';
import {
  IAgent,
  AgentConfig,
  AgentTask,
  AgentResponse,
} from '../common/interfaces/agent.interface';
import { ChatMessage } from '../common/interfaces/model.interface';

@Injectable()
export class AgentsService {
  private agents: Map<string, IAgent> = new Map();

  constructor(
    private modelsService: ModelsService,
    private mcpService: MCPService,
  ) {}

  registerAgent(agent: IAgent): void {
    this.agents.set(agent.id, agent);
  }

  getAgent(id: string): IAgent | undefined {
    return this.agents.get(id);
  }

  listAgents(): IAgent[] {
    return Array.from(this.agents.values());
  }

  async createAgent(config: AgentConfig): Promise<IAgent> {
    const agent = new (class extends BaseAgent {
      canHandle(task: AgentTask): boolean {
        // Default implementation: agent can handle any task
        // Override in specific agent implementations
        return true;
      }
    })(config, this.modelsService, this.mcpService);

    this.registerAgent(agent);
    return agent;
  }

  async selectAgent(task: AgentTask): Promise<IAgent | null> {
    // Simple selection: find first agent that can handle the task
    for (const agent of this.agents.values()) {
      if (agent.canHandle(task)) {
        return agent;
      }
    }
    return null;
  }

  async processWithAgent(
    agentId: string,
    task: AgentTask,
    context: ChatMessage[],
  ): Promise<AgentResponse> {
    const agent = this.getAgent(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }
    return agent.process(task, context);
  }

  async processWithAutoSelect(
    task: AgentTask,
    context: ChatMessage[],
  ): Promise<AgentResponse> {
    const agent = await this.selectAgent(task);
    if (!agent) {
      throw new Error(`No agent can handle task: ${task.input}`);
    }
    return agent.process(task, context);
  }
}

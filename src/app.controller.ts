import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  Delete,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { AppService } from './app.service';
import { ConversationService } from './conversation/conversation.service';
import { AgentsService } from './agents/agents.service';
import { OrchestratorService } from './agents/orchestrator.service';
import { ModelsService } from './models/models.service';
import { MCPService } from './mcp/mcp.service';
import { MessageRole } from './entities/message.entity';
import { AgentConfig } from './common/interfaces/agent.interface';

@Controller('api')
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly conversationService: ConversationService,
    private readonly agentsService: AgentsService,
    private readonly orchestratorService: OrchestratorService,
    private readonly modelsService: ModelsService,
    private readonly mcpService: MCPService,
  ) {}

  @Get('health')
  getHealth() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  // Conversation endpoints
  @Post('conversations')
  async createConversation(
    @Body()
    body: {
      userId?: string;
      title?: string;
      systemPrompt?: string;
      metadata?: Record<string, any>;
    },
  ) {
    return this.conversationService.createConversation(
      body.userId,
      body.title,
      body.systemPrompt,
      body.metadata,
    );
  }

  @Get('conversations')
  async listConversations(@Query('userId') userId?: string) {
    return this.conversationService.listConversations(userId);
  }

  @Get('conversations/:id')
  async getConversation(@Param('id') id: string) {
    return this.conversationService.getConversation(id);
  }

  @Delete('conversations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteConversation(@Param('id') id: string) {
    await this.conversationService.deleteConversation(id);
  }

  // Message endpoints
  @Post('conversations/:id/messages')
  async addMessage(
    @Param('id') conversationId: string,
    @Body()
    body: {
      role: MessageRole;
      content: string;
      model?: string;
      agentId?: string;
      toolCalls?: any[];
      metadata?: Record<string, any>;
    },
  ) {
    return this.conversationService.addMessage(
      conversationId,
      body.role,
      body.content,
      body.model,
      body.agentId,
      body.toolCalls,
      body.metadata,
    );
  }

  @Get('conversations/:id/messages')
  async getMessages(@Param('id') conversationId: string) {
    return this.conversationService.getMessages(conversationId);
  }

  // Chat endpoint
  @Post('chat')
  async chat(
    @Body()
    body: {
      conversationId: string;
      message: string;
      model?: string;
      agentId?: string;
      agentIds?: string[];
      strategy?: 'sequential' | 'parallel' | 'auto';
    },
  ) {
    const conversation = await this.conversationService.getConversation(
      body.conversationId,
    );
    // Add user message
    await this.conversationService.addMessage(
      body.conversationId,
      MessageRole.USER,
      body.message,
    );

    let response: any;

    if (body.agentIds && body.agentIds.length > 0) {
      // Multi-agent orchestration
      const task = {
        id: `task-${Date.now()}`,
        agentId: body.agentId || 'default',
        conversationId: body.conversationId,
        input: body.message,
      };

      const results = await this.orchestratorService.orchestrate(
        task,
        body.strategy || 'auto',
        body.agentIds,
      );
      console.log(22222, results)
      // Use the last agent's response or combine them
      const finalResponse = results[results.length - 1];
      
      await this.conversationService.addMessage(
        body.conversationId,
        MessageRole.ASSISTANT,
        finalResponse.content,
        body.model,
        finalResponse.agentId,
        finalResponse.toolCalls,
        finalResponse.metadata,
      );

      response = {
        content: finalResponse.content,
        agentId: finalResponse.agentId,
        allResponses: results,
      };
    } else if (body.agentId) {
      // Single agent
      const task = {
        id: `task-${Date.now()}`,
        agentId: body.agentId,
        conversationId: body.conversationId,
        input: body.message,
      };

      const context = await this.conversationService.getConversationContext(
        body.conversationId,
      );

      const agentResponse = await this.agentsService.processWithAgent(
        body.agentId,
        task,
        context,
      );

      await this.conversationService.addMessage(
        body.conversationId,
        MessageRole.ASSISTANT,
        agentResponse.content,
        body.model,
        agentResponse.agentId,
        agentResponse.toolCalls,
        agentResponse.metadata,
      );

      response = {
        content: agentResponse.content,
        agentId: agentResponse.agentId,
        metadata: agentResponse.metadata,
      };
    } else {
      // Direct model call
      const context = await this.conversationService.getConversationContext(
        body.conversationId,
      );

      const modelResponse = await this.modelsService.chat(
        body.model || 'GLM-4-Flash',
        [
          ...(conversation.systemPrompt
            ? [{ role: 'system' as const, content: conversation.systemPrompt }]
            : []),
          ...context,
          { role: 'user' as const, content: body.message },
        ],
      );

      await this.conversationService.addMessage(
        body.conversationId,
        MessageRole.ASSISTANT,
        modelResponse.content,
        body.model || 'GLM-4-Flash',
      );

      response = {
        content: modelResponse.content,
        model: modelResponse.model,
        usage: modelResponse.usage,
      };
    }

    return response;
  }

  // Chat stream endpoint (Server-Sent Events)
  @Post('chat/stream')
  async chatStream(
    @Body()
    body: {
      conversationId: string;
      message: string;
      model?: string;
    },
    @Res({ passthrough: false }) res: Response,
  ): Promise<void> {
    const conversation = await this.conversationService.getConversation(
      body.conversationId,
    );
    await this.conversationService.addMessage(
      body.conversationId,
      MessageRole.USER,
      body.message,
    );
    const context = await this.conversationService.getConversationContext(
      body.conversationId,
    );
    const messages = [
      ...(conversation.systemPrompt
        ? [{ role: 'system' as const, content: conversation.systemPrompt }]
        : []),
      ...context,
      { role: 'user' as const, content: body.message },
    ];

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    let fullContent = '';
    try {
      const stream = this.modelsService.streamChat(
        body.model || 'GLM-4-Flash',
        messages,
      );
      for await (const chunk of stream) {
        if (chunk.content) {
          fullContent += chunk.content;
          res.write(`data: ${JSON.stringify({ content: chunk.content })}\n\n`);
        }
      }
      await this.conversationService.addMessage(
        body.conversationId,
        MessageRole.ASSISTANT,
        fullContent,
        body.model || 'GLM-4-Flash',
      );
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    } catch (err) {
      res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    } finally {
      res.end();
    }
  }

  // Agent endpoints
  @Post('agents')
  async createAgent(@Body() config: AgentConfig) {
    return this.agentsService.createAgent(config);
  }

  @Get('agents')
  async listAgents() {
    return this.agentsService.listAgents();
  }

  @Get('agents/:id')
  async getAgent(@Param('id') id: string) {
    return this.agentsService.getAgent(id);
  }

  // Model endpoints
  @Get('models')
  async listModels() {
    return this.modelsService.listModels();
  }

  // MCP endpoints
  @Get('mcp/servers')
  async listMCPServers() {
    return this.mcpService.listServers();
  }

  @Get('mcp/skills')
  async listSkills() {
    return this.mcpService.listSkills();
  }

  @Get('mcp/tools')
  async listTools() {
    return this.mcpService.getAvailableTools();
  }
}

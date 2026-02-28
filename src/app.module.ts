import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConversationModule } from './conversation/conversation.module';
import { ContextModule } from './context/context.module';
import { ModelsModule } from './models/models.module';
import { MCPModule } from './mcp/mcp.module';
import { AgentsModule } from './agents/agents.module';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { Context } from './entities/context.entity';
import { MCPService } from './mcp/mcp.service';
import { AgentsService } from './agents/agents.service';
import { exampleSkills } from './mcp/examples/skills.example';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'agent-service.db',
      entities: [Conversation, Message, Context],
      synchronize: true, // Set to false in production
    }),
    ConversationModule,
    ContextModule,
    ModelsModule,
    MCPModule,
    AgentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnModuleInit {
  constructor(
    private mcpService: MCPService,
    private agentsService: AgentsService,
  ) {}

  async onModuleInit() {
    // 注册示例Skills
    exampleSkills.forEach((skill) => {
      this.mcpService.registerSkill(skill);
    });

    // 注册示例MCP服务器
    this.mcpService.registerServer({
      name: 'example-server',
      version: '1.0.0',
      capabilities: ['tools'],
      tools: [
        {
          name: 'example-tool',
          description: '示例工具',
          inputSchema: {
            type: 'object',
            properties: {
              input: { type: 'string' },
            },
          },
        },
      ],
    });

    // 创建示例Agents
    await this.agentsService.createAgent({
      id: 'research-agent',
      name: '研究助手',
      description: '专门用于研究和信息收集的Agent',
      model: 'GLM-4-Flash',
      systemPrompt: `你是一个专业的研究助手。你的任务是收集和分析信息，提供准确、详细的研究报告。`,
      skills: ['web-search-skill'],
    });

    await this.agentsService.createAgent({
      id: 'coding-agent',
      name: '编程助手',
      description: '专门用于代码编写和调试的Agent',
      model: 'GLM-4-Flash',
      systemPrompt: `你是一个专业的编程助手。你的任务是编写高质量、可维护的代码，调试和修复问题。`,
      skills: ['calculator-skill'],
    });

    console.log('示例Skills、MCP服务器和Agents已注册');
  }
}

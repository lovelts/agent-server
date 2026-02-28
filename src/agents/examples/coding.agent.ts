import { Injectable } from '@nestjs/common';
import { BaseAgent } from '../base.agent';
import { AgentTask, AgentConfig } from '../../common/interfaces/agent.interface';
import { ModelsService } from '../../models/models.service';
import { MCPService } from '../../mcp/mcp.service';

/**
 * 编程型Agent示例
 * 专门用于代码编写和调试任务
 */
@Injectable()
export class CodingAgent extends BaseAgent {
  constructor(modelsService: ModelsService, mcpService: MCPService) {
    const config: AgentConfig = {
      id: 'coding-agent',
      name: '编程助手',
      description: '专门用于代码编写、调试和优化的Agent',
      model: 'gpt-4',
      systemPrompt: `你是一个专业的编程助手。你的任务是：
1. 编写高质量、可维护的代码
2. 调试和修复代码问题
3. 优化代码性能
4. 提供清晰的代码注释和文档
5. 遵循最佳实践和编码规范`,
      tools: ['code_executor', 'file_manager'],
      maxIterations: 10,
    };
    super(config, modelsService, mcpService);
  }

  canHandle(task: AgentTask): boolean {
    // 可以处理包含编程、代码、开发等关键词的任务
    const keywords = ['代码', '编程', '开发', '调试', '实现', 'code', 'program', 'develop', 'debug', 'implement'];
    const input = task.input.toLowerCase();
    return keywords.some(keyword => input.includes(keyword.toLowerCase()));
  }
}

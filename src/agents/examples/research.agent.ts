import { Injectable } from '@nestjs/common';
import { BaseAgent } from '../base.agent';
import { AgentTask, AgentConfig } from '../../common/interfaces/agent.interface';
import { ModelsService } from '../../models/models.service';
import { MCPService } from '../../mcp/mcp.service';

/**
 * 研究型Agent示例
 * 专门用于信息收集和研究任务
 */
@Injectable()
export class ResearchAgent extends BaseAgent {
  constructor(modelsService: ModelsService, mcpService: MCPService) {
    const config: AgentConfig = {
      id: 'research-agent',
      name: '研究助手',
      description: '专门用于研究和信息收集的Agent',
      model: 'gpt-4',
      systemPrompt: `你是一个专业的研究助手。你的任务是：
1. 收集和分析信息
2. 提供准确、详细的研究报告
3. 引用可靠的来源
4. 以结构化的方式呈现信息`,
      maxIterations: 5,
    };
    super(config, modelsService, mcpService);
  }

  canHandle(task: AgentTask): boolean {
    // 可以处理包含研究、分析、调查等关键词的任务
    const keywords = ['研究', '分析', '调查', '收集', '信息', 'research', 'analyze', 'investigate'];
    const input = task.input.toLowerCase();
    return keywords.some(keyword => input.includes(keyword.toLowerCase()));
  }
}

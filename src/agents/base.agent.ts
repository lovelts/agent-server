import { Injectable } from '@nestjs/common';
import { ModelsService } from '../models/models.service';
import { MCPService } from '../mcp/mcp.service';
import {
  IAgent,
  AgentConfig,
  AgentTask,
  AgentResponse,
  AgentExecutionState,
  DecisionResult,
  TaskDecomposition,
} from '../common/interfaces/agent.interface';
import { ChatMessage } from '../common/interfaces/model.interface';

const DEFAULT_MAX_ITERATIONS = 10;

/** ReAct 风格 Agent：拆分任务 → 任务分析 → 决策循环 → 工具/文件 → 状态更新 → 再决策 → 完成 */
@Injectable()
export abstract class BaseAgent implements IAgent {
  protected config: AgentConfig;
  protected modelsService: ModelsService;
  protected mcpService: MCPService;

  constructor(
    config: AgentConfig,
    modelsService: ModelsService,
    mcpService: MCPService,
  ) {
    this.config = config;
    this.modelsService = modelsService;
    this.mcpService = mcpService;
  }

  get id(): string {
    return this.config.id;
  }

  get name(): string {
    return this.config.name;
  }

  abstract canHandle(task: AgentTask): boolean;

  /**
   * 主流程：拆分任务 → 任务分析 → 决策循环(决策→工具调用/文件→状态更新→再决策) → 完成
   */
  async process(task: AgentTask, context: ChatMessage[]): Promise<AgentResponse> {
    // 1. 拆分任务（可选）
    const decomposition = await this.decomposeTask(task.input);
    const subtasks = decomposition?.subtasks?.length
      ? decomposition.subtasks
      : [task.input];

    const state: AgentExecutionState = {
      task: { ...task, input: subtasks[0] },
      context,
      history: [],
      currentStep: 0,
      done: false,
    };

    // 2. 决策循环
    const maxIterations = this.config.maxIterations ?? DEFAULT_MAX_ITERATIONS;
    let finalContent = '';

    while (!state.done && state.currentStep < maxIterations) {
      const decision = await this.executeDecision(state);
      state.currentStep += 1;

      if (decision.finalAnswer !== undefined && decision.finalAnswer !== '') {
        finalContent = decision.finalAnswer;
        state.done = true;
        break;
      }

      if (decision.toolCalls && decision.toolCalls.length > 0) {
        const toolResults = await this.handleToolCalls(decision.toolCalls);
        state.history.push({
          step: state.currentStep,
          reasoning: decision.reasoning,
          toolCalls: decision.toolCalls,
          toolResults,
          observation: JSON.stringify(toolResults),
        });
      } else {
        state.history.push({
          step: state.currentStep,
          reasoning: decision.reasoning,
        });
      }

      state.done = await this.shouldFinish(state, decision);
      if (state.done && !finalContent) {
        finalContent = decision.reasoning || 'Task completed.';
      }
    }

    if (!finalContent && state.history.length > 0) {
      const last = state.history[state.history.length - 1];
      finalContent = last.observation || last.reasoning || 'No final answer.';
    }

    return {
      agentId: this.id,
      content: finalContent,
      toolCalls: state.history.flatMap((h) => h.toolCalls || []),
      metadata: { steps: state.currentStep, history: state.history },
    };
  }

  /** 拆分任务：将用户输入拆成子任务列表 */
  protected async decomposeTask(input: string): Promise<TaskDecomposition | null> {
    if (!input?.trim()) return null;
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: `You are a task decomposer. Given a user request, output a JSON object with a "subtasks" array of strings (each is one clear subtask). If the request is already a single clear task, return one element. Example: {"subtasks":["step 1","step 2"]}. Only output the JSON, no other text.`,
      },
      { role: 'user', content: input },
    ];
    try {
      const res = await this.modelsService.chat(this.config.model, messages);
      const text = res.content.trim();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as TaskDecomposition;
      }
    } catch {
      // ignore parse/LLM errors, fallback to single task
    }
    return { subtasks: [input] };
  }

  /** 执行单步决策：调用 LLM 得到 reasoning + tool_calls 或 final_answer */
  protected async executeDecision(
    state: AgentExecutionState,
  ): Promise<DecisionResult> {
    const decisionPrompt = this.buildDecisionPrompt(state);
    const messages = this.buildMessagesForDecision(state.task, state.context, decisionPrompt);
    const response = await this.modelsService.chat(this.config.model, messages);
    return this.parseDecisionFromResponse(response.content);
  }

  /** 构建决策用 prompt：包含当前状态与历史 */
  protected buildDecisionPrompt(state: AgentExecutionState): string {
    const historyText =
      state.history.length === 0
        ? 'No previous steps yet.'
        : state.history
            .map(
              (h, i) =>
                `Step ${i + 1}: ${h.reasoning || ''} ${h.toolCalls ? `Tool calls: ${JSON.stringify(h.toolCalls)}` : ''} ${h.observation ? `Observation: ${h.observation}` : ''}`,
            )
            .join('\n');
    return `Current task: ${state.task.input}\n\nPrevious steps:\n${historyText}\n\nDecide next step. Respond with a JSON object only. Choose one:
- To use tools: {"reasoning":"...", "toolCalls":[{"id":"1","name":"tool_name","arguments":"{\\"key\\":\\"value\\"}"}]}
- To finish: {"reasoning":"...", "finalAnswer":"your final answer to the user"}`;
  }

  protected buildMessagesForDecision(
    task: AgentTask,
    context: ChatMessage[],
    decisionPrompt: string,
  ): ChatMessage[] {
    const messages: ChatMessage[] = [];
    if (this.config.systemPrompt) {
      messages.push({ role: 'system', content: this.config.systemPrompt });
    }
    messages.push(...context);
    messages.push({
      role: 'user',
      content: decisionPrompt,
    });
    return messages;
  }

  /** 从 LLM 输出解析出 DecisionResult */
  protected parseDecisionFromResponse(content: string): DecisionResult {
    const trimmed = content.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const obj = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
        return {
          reasoning: typeof obj.reasoning === 'string' ? obj.reasoning : undefined,
          toolCalls: Array.isArray(obj.toolCalls) ? (obj.toolCalls as DecisionResult['toolCalls']) : undefined,
          finalAnswer: typeof obj.finalAnswer === 'string' ? obj.finalAnswer : undefined,
          done: Boolean(obj.finalAnswer),
        };
      } catch {
        // fallthrough
      }
    }
    return { reasoning: trimmed, done: true, finalAnswer: trimmed };
  }

  /** 判断是否应结束循环（可被子类覆盖） */
  protected async shouldFinish(
    state: AgentExecutionState,
    lastDecision: DecisionResult,
  ): Promise<boolean> {
    return Boolean(lastDecision.finalAnswer);
  }

  protected buildMessages(task: AgentTask, context: ChatMessage[]): ChatMessage[] {
    const messages: ChatMessage[] = [];

    if (this.config.systemPrompt) {
      messages.push({
        role: 'system',
        content: this.config.systemPrompt,
      });
    }

    messages.push(...context);

    messages.push({
      role: 'user',
      content: task.input,
    });

    return messages;
  }

  protected async handleToolCalls(toolCalls: any[]): Promise<any[]> {
    const results = [];
    for (const toolCall of toolCalls) {
      const name = toolCall.function?.name ?? toolCall.name;
      const argsStr = toolCall.function?.arguments ?? toolCall.arguments ?? '{}';
      const toolCallId = toolCall.id ?? toolCall.function?.name ?? `call_${results.length}`;
      try {
        const params = typeof argsStr === 'string' ? JSON.parse(argsStr) : argsStr;

        if (this.config.skills?.includes(name)) {
          const result = await this.mcpService.executeSkill(name, params);
          results.push({
            toolCallId,
            result,
          });
        } else {
          const tools = this.mcpService.getAvailableTools();
          const tool = tools.find((t) => t.name === name);
          if (tool) {
            const serverName = 'default';
            const result = await this.mcpService.callTool(
              serverName,
              name,
              params,
            );
            results.push({
              toolCallId,
              result,
            });
          } else {
            results.push({
              toolCallId,
              error: `Unknown tool: ${name}`,
            });
          }
        }
      } catch (error) {
        results.push({
          toolCallId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return results;
  }
}

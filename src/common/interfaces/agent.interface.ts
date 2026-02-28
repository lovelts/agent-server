import { ChatMessage, ModelResponse } from './model.interface';

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  model: string;
  systemPrompt?: string;
  tools?: string[];
  skills?: string[];
  maxIterations?: number;
}

export interface AgentTask {
  id: string;
  agentId: string;
  conversationId: string;
  input: string;
  context?: Record<string, any>;
  priority?: number;
}

export interface AgentResponse {
  agentId: string;
  content: string;
  toolCalls?: any[];
  metadata?: Record<string, any>;
}

/** 任务拆分结果：将用户输入拆成可执行的子任务 */
export interface TaskDecomposition {
  subtasks: string[];
  reasoning?: string;
}

/** 单步决策结果：推理 + 工具调用 或 最终回答 */
export interface DecisionResult {
  reasoning?: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: string;
  }>;
  finalAnswer?: string;
  done?: boolean;
}

/** Agent 执行状态：用于决策循环中的状态传递 */
export interface AgentExecutionState {
  task: AgentTask;
  context: ChatMessage[];
  /** 已执行的步骤历史（reasoning + tool_calls + results） */
  history: Array<{
    step: number;
    reasoning?: string;
    toolCalls?: any[];
    toolResults?: any[];
    observation?: string;
  }>;
  currentStep: number;
  /** 当前轮次是否已完成（有 final_answer 或达到 maxIterations） */
  done: boolean;
}

export interface IAgent {
  id: string;
  name: string;
  process(task: AgentTask, context: ChatMessage[]): Promise<AgentResponse>;
  canHandle(task: AgentTask): boolean;
}

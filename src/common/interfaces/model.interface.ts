export interface ModelConfig {
  provider: 'openai' | 'anthropic' | 'zhipuai' | 'local' | 'custom';
  model: string;
  apiKey?: string;
  baseURL?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  [key: string]: any;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ModelResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  toolCalls?: ToolCall[];
  finishReason?: string;
}

export interface IModelAdapter {
  chat(messages: ChatMessage[], config?: Partial<ModelConfig>): Promise<ModelResponse>;
  streamChat?(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): AsyncGenerator<ModelResponse, void, unknown>;
}

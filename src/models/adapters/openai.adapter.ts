import { Injectable } from '@nestjs/common';
import { ChatZhipuAI } from '@langchain/community/chat_models/zhipuai';
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages';
import { BaseModelAdapter } from './base.adapter';
import {
  ModelConfig,
  ChatMessage,
  ModelResponse,
} from '../../common/interfaces/model.interface';

@Injectable()
export class OpenAIAdapter extends BaseModelAdapter {
  private llm: ChatZhipuAI;

  constructor(config: ModelConfig) {
    super(config);
    this.llm = new ChatZhipuAI({
      zhipuAIApiKey: config.apiKey || process.env.ZHIPUAI_API_KEY,
      model: config.model || 'GLM-4-Flash',
      temperature: config.temperature ?? 0.7,
    });
  }

  async chat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): Promise<ModelResponse> {
    const mergedConfig = this.mergeConfig(config);
    
    // Update model and temperature if provided in config
    if (config?.model || config?.temperature !== undefined) {
      this.llm = new ChatZhipuAI({
        zhipuAIApiKey: mergedConfig.apiKey || process.env.ZHIPUAI_API_KEY,
        model: mergedConfig.model || 'GLM-4-Flash',
        temperature: mergedConfig.temperature ?? 0.7,
      });
    }

    // Convert ChatMessage[] to LangChain messages
    const langchainMessages = messages.map((msg) => {
      switch (msg.role) {
        case 'system':
          return new SystemMessage(msg.content);
        case 'user':
          return new HumanMessage(msg.content);
        case 'assistant':
          return new AIMessage(msg.content);
        default:
          return new HumanMessage(msg.content);
      }
    });

    const response = await this.llm.invoke(langchainMessages);
    const content = typeof response.content === 'string' 
      ? response.content 
      : JSON.stringify(response.content);

    // Extract usage information from response metadata if available
    const responseMetadata = (response as any).response_metadata;
    const usage = responseMetadata?.token_usage || responseMetadata?.usage;

    return {
      content,
      model: mergedConfig.model || 'GLM-4-Flash',
      usage: usage
        ? {
            promptTokens: usage.prompt_tokens || usage.input_tokens || 0,
            completionTokens: usage.completion_tokens || usage.output_tokens || 0,
            totalTokens: usage.total_tokens || (usage.prompt_tokens || 0) + (usage.completion_tokens || 0),
          }
        : undefined,
      finishReason: responseMetadata?.finish_reason || responseMetadata?.stop_reason,
    };
  }

  async *streamChat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): AsyncGenerator<ModelResponse, void, unknown> {
    const mergedConfig = this.mergeConfig(config);
    
    // Update model and temperature if provided in config
    if (config?.model || config?.temperature !== undefined) {
      this.llm = new ChatZhipuAI({
        zhipuAIApiKey: mergedConfig.apiKey || process.env.ZHIPUAI_API_KEY,
        model: mergedConfig.model || 'GLM-4-Flash',
        temperature: mergedConfig.temperature ?? 0.7,
      });
    }

    // Convert ChatMessage[] to LangChain messages
    const langchainMessages = messages.map((msg) => {
      switch (msg.role) {
        case 'system':
          return new SystemMessage(msg.content);
        case 'user':
          return new HumanMessage(msg.content);
        case 'assistant':
          return new AIMessage(msg.content);
        default:
          return new HumanMessage(msg.content);
      }
    });

    const stream = await this.llm.stream(langchainMessages);
    
    for await (const chunk of stream) {
      const content = typeof chunk.content === 'string' 
        ? chunk.content 
        : JSON.stringify(chunk.content);
      
      if (content) {
        yield {
          content,
          model: mergedConfig.model || 'GLM-4-Flash',
        };
      }
    }
  }
}

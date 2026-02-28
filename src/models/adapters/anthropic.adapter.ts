import { Injectable } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { BaseModelAdapter } from './base.adapter';
import {
  ModelConfig,
  ChatMessage,
  ModelResponse,
} from '../../common/interfaces/model.interface';

@Injectable()
export class AnthropicAdapter extends BaseModelAdapter {
  private client: Anthropic;

  constructor(config: ModelConfig) {
    super(config);
    this.client = new Anthropic({
      apiKey: config.apiKey || process.env.ANTHROPIC_API_KEY,
      baseURL: config.baseURL,
    });
  }

  async chat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): Promise<ModelResponse> {
    const mergedConfig = this.mergeConfig(config);
    
    // Convert messages format for Anthropic
    const systemMessage = messages.find((m) => m.role === 'system');
    const conversationMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));

    const response = await this.client.messages.create({
      model: mergedConfig.model,
      max_tokens: mergedConfig.maxTokens ?? 4096,
      temperature: mergedConfig.temperature ?? 0.7,
      system: systemMessage?.content,
      messages: conversationMessages as any,
    });

    const content = response.content[0];
    return {
      content:
        content.type === 'text' ? content.text : JSON.stringify(content),
      model: response.model,
      usage: {
        promptTokens: response.usage.input_tokens,
        completionTokens: response.usage.output_tokens,
        totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      },
      finishReason: response.stop_reason,
    };
  }

  async *streamChat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): AsyncGenerator<ModelResponse, void, unknown> {
    const mergedConfig = this.mergeConfig(config);
    
    const systemMessage = messages.find((m) => m.role === 'system');
    const conversationMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));

    const stream = await this.client.messages.stream({
      model: mergedConfig.model,
      max_tokens: mergedConfig.maxTokens ?? 4096,
      temperature: mergedConfig.temperature ?? 0.7,
      system: systemMessage?.content,
      messages: conversationMessages as any,
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        yield {
          content: chunk.delta.text,
          model: mergedConfig.model,
        };
      }
    }
  }
}

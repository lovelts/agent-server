import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAIAdapter } from './adapters/openai.adapter';
import { AnthropicAdapter } from './adapters/anthropic.adapter';
import { BaseModelAdapter } from './adapters/base.adapter';
import {
  IModelAdapter,
  ModelConfig,
  ChatMessage,
  ModelResponse,
} from '../common/interfaces/model.interface';

@Injectable()
export class ModelsService {
  private adapters: Map<string, IModelAdapter> = new Map();

  constructor(private configService: ConfigService) {
    this.initializeDefaultModels();
  }

  private initializeDefaultModels() {
    // Initialize ZhipuAI models
    const zhipuaiModels = ['GLM-4-Flash', 'GLM-4', 'GLM-3-Turbo'];
    zhipuaiModels.forEach((model) => {
      this.registerAdapter(model, {
        provider: 'zhipuai',
        model,
        apiKey: this.configService.get<string>('ZHIPUAI_API_KEY'),
      });
    });

    // Initialize Anthropic models
    const anthropicModels = ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'];
    anthropicModels.forEach((model) => {
      this.registerAdapter(model, {
        provider: 'anthropic',
        model,
        apiKey: this.configService.get<string>('ANTHROPIC_API_KEY'),
      });
    });
  }

  registerAdapter(modelName: string, config: ModelConfig): void {
    let adapter: BaseModelAdapter;

    switch (config.provider) {
      case 'zhipuai':
        adapter = new OpenAIAdapter(config); // OpenAIAdapter now uses ZhipuAI
        break;
      case 'openai':
        adapter = new OpenAIAdapter(config);
        break;
      case 'anthropic':
        adapter = new AnthropicAdapter(config);
        break;
      default:
        throw new Error(`Unsupported provider: ${config.provider}`);
    }

    this.adapters.set(modelName, adapter);
  }

  getAdapter(modelName: string): IModelAdapter {
    const adapter = this.adapters.get(modelName);
    if (!adapter) {
      throw new NotFoundException(`Model adapter not found: ${modelName}`);
    }
    return adapter;
  }

  async chat(
    modelName: string,
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): Promise<ModelResponse> {
    const adapter = this.getAdapter(modelName);
    return adapter.chat(messages, config);
  }

  async *streamChat(
    modelName: string,
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): AsyncGenerator<ModelResponse, void, unknown> {
    const adapter = this.getAdapter(modelName);
    if (!adapter.streamChat) {
      throw new Error(`Model ${modelName} does not support streaming`);
    }
    yield* adapter.streamChat(messages, config);
  }

  listModels(): string[] {
    return Array.from(this.adapters.keys());
  }
}

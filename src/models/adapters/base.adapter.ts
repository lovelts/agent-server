import { Injectable } from '@nestjs/common';
import {
  IModelAdapter,
  ModelConfig,
  ChatMessage,
  ModelResponse,
} from '../../common/interfaces/model.interface';

@Injectable()
export abstract class BaseModelAdapter implements IModelAdapter {
  protected config: ModelConfig;

  constructor(config: ModelConfig) {
    this.config = config;
  }

  abstract chat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): Promise<ModelResponse>;

  abstract streamChat?(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
  ): AsyncGenerator<ModelResponse, void, unknown>;

  protected mergeConfig(override?: Partial<ModelConfig>): ModelConfig {
    return { ...this.config, ...override };
  }
}

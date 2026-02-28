import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Context } from '../entities/context.entity';
import { Message, MessageRole } from '../entities/message.entity';
import { ChatMessage } from '../common/interfaces/model.interface';

@Injectable()
export class ContextService {
  constructor(
    @InjectRepository(Context)
    private contextRepository: Repository<Context>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async saveContext(
    conversationId: string,
    contextData: string,
    metadata?: Record<string, any>,
  ): Promise<Context> {
    const context = this.contextRepository.create({
      conversationId,
      contextData,
      metadata,
    });
    return this.contextRepository.save(context);
  }

  async getContext(conversationId: string): Promise<Context | null> {
    return this.contextRepository.findOne({
      where: { conversationId },
      order: { createdAt: 'DESC' },
    });
  }

  async buildContextFromMessages(
    conversationId: string,
    maxMessages: number = 20,
  ): Promise<ChatMessage[]> {
    const messages = await this.messageRepository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
      take: maxMessages,
    });

    return messages.map((msg) => ({
      role: msg.role as 'system' | 'user' | 'assistant' | 'tool',
      content: msg.content,
      name: msg.metadata?.name,
      toolCalls: msg.toolCalls,
      toolCallId: msg.metadata?.toolCallId,
    }));
  }

  async getRecentContext(
    conversationId: string,
    limit: number = 10,
  ): Promise<ChatMessage[]> {
    const messages = await this.messageRepository.find({
      where: { conversationId },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return messages
      .reverse()
      .map((msg) => ({
        role: msg.role as 'system' | 'user' | 'assistant' | 'tool',
        content: msg.content,
        name: msg.metadata?.name,
        toolCalls: msg.toolCalls,
        toolCallId: msg.metadata?.toolCallId,
      }));
  }

  async updateContext(
    conversationId: string,
    contextData: string,
    metadata?: Record<string, any>,
  ): Promise<Context> {
    const existing = await this.getContext(conversationId);
    if (existing) {
      existing.contextData = contextData;
      existing.metadata = { ...existing.metadata, ...metadata };
      return this.contextRepository.save(existing);
    }
    return this.saveContext(conversationId, contextData, metadata);
  }

  async clearContext(conversationId: string): Promise<void> {
    await this.contextRepository.delete({ conversationId });
  }
}

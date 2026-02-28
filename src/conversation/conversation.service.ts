import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../entities/conversation.entity';
import { Message, MessageRole } from '../entities/message.entity';
import { ContextService } from '../context/context.service';

@Injectable()
export class ConversationService {
  constructor(
    @InjectRepository(Conversation)
    private conversationRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    private contextService: ContextService,
  ) {}

  async createConversation(
    userId?: string,
    title?: string,
    systemPrompt?: string,
    metadata?: Record<string, any>,
  ): Promise<Conversation> {
    const conversation = this.conversationRepository.create({
      userId,
      title: title || 'New Conversation',
      systemPrompt,
      metadata,
    });
    return this.conversationRepository.save(conversation);
  }

  async getConversation(id: string): Promise<Conversation> {
    const conversation = await this.conversationRepository.findOne({
      where: { id },
      relations: ['messages'],
    });
    if (!conversation) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }
    return conversation;
  }

  async addMessage(
    conversationId: string,
    role: MessageRole,
    content: string,
    model?: string,
    agentId?: string,
    toolCalls?: any[],
    metadata?: Record<string, any>,
  ): Promise<Message> {
    if (!conversationId) {
      throw new BadRequestException('conversationId is required');
    }
    const message = this.messageRepository.create({
      conversationId,
      role,
      content,
      model,
      agentId,
      toolCalls,
      metadata,
    });
    return this.messageRepository.save(message);
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    return this.messageRepository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });
  }

  async updateConversation(
    id: string,
    updates: Partial<Conversation>,
  ): Promise<Conversation> {
    const conversation = await this.getConversation(id);
    Object.assign(conversation, updates);
    return this.conversationRepository.save(conversation);
  }

  async deleteConversation(id: string): Promise<void> {
    await this.contextService.clearContext(id);
    await this.conversationRepository.delete(id);
  }

  async listConversations(userId?: string): Promise<Conversation[]> {
    const where = userId ? { userId } : {};
    return this.conversationRepository.find({
      where,
      order: { updatedAt: 'DESC' },
      relations: ['messages'],
    });
  }

  async getConversationContext(conversationId: string) {
    return this.contextService.buildContextFromMessages(conversationId);
  }
}

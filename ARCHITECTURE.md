# 架构设计文档

## 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                    API Layer (REST)                      │
│                  (app.controller.ts)                     │
└──────────────────────┬──────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
┌───────▼──────┐ ┌─────▼──────┐ ┌─────▼──────┐
│ Conversation │ │   Agents   │ │   Models   │
│   Service    │ │  Service   │ │  Service   │
└───────┬──────┘ └─────┬──────┘ └─────┬──────┘
        │              │              │
        │      ┌───────▼───────┐     │
        │      │ Orchestrator  │     │
        │      │   Service     │     │
        │      └───────┬───────┘     │
        │              │              │
┌───────▼──────────────▼──────────────▼──────┐
│          Context Management                 │
│         (Context Service)                   │
└───────┬─────────────────────────────────────┘
        │
┌───────▼─────────────────────────────────────┐
│         MCP & Skills Layer                   │
│      (MCP Service)                           │
└───────┬─────────────────────────────────────┘
        │
┌───────▼─────────────────────────────────────┐
│         Data Layer (TypeORM)                 │
│   (Conversation, Message, Context)           │
└──────────────────────────────────────────────┘
```

## 核心模块

### 1. 上下文管理 (Context Module)

**职责**：
- 管理对话上下文数据
- 构建和维护消息历史
- 上下文压缩和优化

**关键组件**：
- `ContextService`: 上下文CRUD操作
- `Context` Entity: 上下文数据存储

**特性**：
- 支持长对话上下文
- 自动上下文构建
- 元数据存储

### 2. 对话管理 (Conversation Module)

**职责**：
- 管理对话会话
- 消息存储和检索
- 对话生命周期管理

**关键组件**：
- `ConversationService`: 对话CRUD操作
- `Conversation` Entity: 对话实体
- `Message` Entity: 消息实体

**特性**：
- 多用户支持
- 系统提示词管理
- 消息元数据

### 3. 模型适配器 (Models Module)

**职责**：
- 统一模型接口
- 多模型支持
- 流式响应

**关键组件**：
- `ModelsService`: 模型管理
- `BaseModelAdapter`: 适配器基类
- `OpenAIAdapter`: OpenAI适配器
- `AnthropicAdapter`: Anthropic适配器

**支持的模型**：
- OpenAI: GPT-4, GPT-3.5-turbo等
- Anthropic: Claude系列
- 可扩展支持更多模型

### 4. MCP和Skills (MCP Module)

**职责**：
- MCP服务器管理
- Skills注册和执行
- 工具调用

**关键组件**：
- `MCPService`: MCP协议实现
- `Skill`: Skill接口定义
- `MCPServer`: MCP服务器定义

**特性**：
- 动态工具发现
- Skill热插拔
- 工具调用链

### 5. Agent系统 (Agents Module)

**职责**：
- Agent注册和管理
- 任务处理和分发
- 多Agent协作

**关键组件**：
- `AgentsService`: Agent管理
- `BaseAgent`: Agent基类
- `OrchestratorService`: 编排服务
- `SequentialOrchestrator`: 顺序执行
- `ParallelOrchestrator`: 并行执行

**协作策略**：
- **Sequential**: 顺序执行，前一个Agent的输出作为下一个的输入
- **Parallel**: 并行执行，所有Agent同时处理任务
- **Auto**: 自动选择策略

## 数据流

### 单Agent处理流程

```
User Input
    │
    ▼
Conversation Service (保存用户消息)
    │
    ▼
Context Service (构建上下文)
    │
    ▼
Agent Service (选择Agent)
    │
    ▼
Model Service (调用模型)
    │
    ▼
Agent (处理工具调用)
    │
    ▼
MCP Service (执行工具/Skills)
    │
    ▼
Conversation Service (保存响应)
    │
    ▼
User Response
```

### 多Agent协作流程

```
User Input
    │
    ▼
Orchestrator Service
    │
    ├─── Sequential ───┐
    │                  │
    │    Agent 1 ──────┼───► Agent 2 ──────┼───► Agent N
    │                  │                    │
    └─── Parallel ─────┼────────────────────┘
                       │
                       ▼
                  Combine Results
                       │
                       ▼
                  User Response
```

## 扩展点

### 添加新模型

1. 创建适配器类继承 `BaseModelAdapter`
2. 实现 `chat` 和 `streamChat` 方法
3. 在 `ModelsService` 中注册

### 添加新Agent

1. 继承 `BaseAgent` 或使用 `AgentsService.createAgent`
2. 实现 `canHandle` 方法
3. 注册到 `AgentsService`

### 添加新Skill

1. 定义Skill接口
2. 实现handler函数
3. 注册到 `MCPService`

### 添加新编排策略

1. 实现 `OrchestrationStrategy` 接口
2. 在 `OrchestratorService` 中注册

## 数据库设计

### Conversation Table
- id (UUID)
- userId (String, nullable)
- title (String)
- systemPrompt (Text, nullable)
- metadata (JSON)
- createdAt, updatedAt

### Message Table
- id (UUID)
- conversationId (UUID, FK)
- role (Enum: user/assistant/system/tool)
- content (Text)
- model (String, nullable)
- agentId (String, nullable)
- toolCalls (JSON, nullable)
- metadata (JSON, nullable)
- createdAt

### Context Table
- id (UUID)
- conversationId (UUID)
- contextData (Text)
- embeddings (JSON, nullable)
- metadata (JSON, nullable)
- createdAt, updatedAt

## 安全考虑

1. **API密钥管理**: 使用环境变量，不硬编码
2. **输入验证**: 使用 `class-validator` 验证输入
3. **SQL注入防护**: 使用TypeORM参数化查询
4. **CORS配置**: 生产环境需要配置允许的源

## 性能优化

1. **上下文压缩**: 长对话自动压缩上下文
2. **缓存**: 可添加Redis缓存常用上下文
3. **连接池**: TypeORM连接池配置
4. **异步处理**: 使用异步/等待模式

## 部署建议

1. **数据库**: 生产环境使用PostgreSQL或MySQL
2. **缓存**: 添加Redis用于会话缓存
3. **监控**: 集成日志和监控系统
4. **扩展**: 支持水平扩展，使用消息队列处理任务

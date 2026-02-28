# Agent Service

一个功能完整的多Agent服务，支持上下文管理、多轮对话、多种AI模型、MCP协议和Skills集成，以及多Agent协作。

## 功能特性

### 1. 上下文管理
- 对话历史持久化存储
- 上下文数据管理
- 支持长对话上下文维护
- 自动上下文压缩和优化

### 2. 多轮对话
- 完整的会话管理
- 消息历史追踪
- 系统提示词支持
- 元数据存储

### 3. 多种模型支持
- 智普AI (GLM-4-Flash, GLM-4, GLM-3-Turbo等)
- Anthropic (Claude系列)
- 可扩展的模型适配器架构
- 流式响应支持

### 4. MCP和Skills
- MCP服务器注册和管理
- Skills注册和执行
- 工具调用支持
- 动态工具发现

### 5. 多Agent协作
- Agent注册和管理
- 顺序执行策略
- 并行执行策略
- 自动Agent选择
- 任务编排

## 快速开始

### 安装依赖

```bash
npm install
```

### 配置环境变量

复制 `.env.example` 到 `.env` 并填入你的API密钥：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入：
- `ZHIPUAI_API_KEY`: 智普AI API密钥（推荐）
- `ANTHROPIC_API_KEY`: Anthropic API密钥

### 启动服务

```bash
# 开发模式
npm run start:dev

# 生产模式
npm run build
npm run start:prod
```

服务将在 `http://localhost:3000` 启动。

## API 使用示例

### 1. 创建对话

```bash
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -d '{
    "title": "我的对话",
    "systemPrompt": "你是一个有用的AI助手"
  }'
```

### 2. 发送消息（单模型）

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "your-conversation-id",
    "message": "你好，请介绍一下自己",
      "model": "GLM-4-Flash"
  }'
```

### 3. 使用Agent

首先创建Agent：

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "id": "research-agent",
    "name": "研究助手",
    "description": "专门用于研究和信息收集的Agent",
    "model": "gpt-4",
    "systemPrompt": "你是一个专业的研究助手，擅长收集和分析信息"
  }'
```

然后使用Agent：

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "your-conversation-id",
    "message": "研究一下人工智能的最新发展",
    "agentId": "research-agent"
  }'
```

### 4. 多Agent协作

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "your-conversation-id",
    "message": "分析这个项目的技术栈和架构",
    "agentIds": ["research-agent", "analysis-agent"],
    "strategy": "sequential"
  }'
```

### 5. 查看对话历史

```bash
curl http://localhost:3000/api/conversations/your-conversation-id/messages
```

## 项目结构

```
src/
├── agents/              # Agent相关模块
│   ├── base.agent.ts   # Agent基类
│   ├── agents.service.ts
│   ├── orchestrator.service.ts  # 多Agent编排
│   └── agents.module.ts
├── context/             # 上下文管理
│   ├── context.service.ts
│   └── context.module.ts
├── conversation/        # 对话管理
│   ├── conversation.service.ts
│   └── conversation.module.ts
├── models/              # 模型适配器
│   ├── adapters/       # 各种模型适配器
│   ├── models.service.ts
│   └── models.module.ts
├── mcp/                 # MCP和Skills
│   ├── mcp.service.ts
│   └── mcp.module.ts
├── entities/            # 数据库实体
├── common/              # 通用接口和类型
└── main.ts              # 应用入口
```

## 扩展开发

### 添加新的模型适配器

1. 在 `src/models/adapters/` 创建新的适配器类
2. 继承 `BaseModelAdapter`
3. 实现 `chat` 和 `streamChat` 方法
4. 在 `ModelsService` 中注册

### 添加新的Agent

```typescript
const agent = await agentsService.createAgent({
  id: 'my-agent',
  name: '我的Agent',
  description: 'Agent描述',
  model: 'gpt-4',
  systemPrompt: '系统提示词',
  tools: ['tool1', 'tool2'],
  skills: ['skill1'],
});
```

### 注册MCP服务器

```typescript
mcpService.registerServer({
  name: 'my-server',
  version: '1.0.0',
  capabilities: ['tools'],
  tools: [
    {
      name: 'my-tool',
      description: '工具描述',
      inputSchema: { /* JSON Schema */ },
    },
  ],
});
```

### 注册Skill

```typescript
mcpService.registerSkill({
  id: 'my-skill',
  name: '我的Skill',
  description: 'Skill描述',
  handler: async (params) => {
    // 处理逻辑
    return result;
  },
  schema: { /* JSON Schema */ },
});
```

## 技术栈

- **框架**: NestJS
- **数据库**: SQLite (TypeORM)
- **AI模型**: OpenAI, Anthropic
- **语言**: TypeScript

## 许可证

MIT

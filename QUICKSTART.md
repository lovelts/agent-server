# 快速启动指南

## 1. 安装依赖

```bash
npm install
```

## 2. 配置环境变量

创建 `.env` 文件（参考 `.env.example`）：

```bash
# 至少需要配置一个API密钥（推荐使用智普AI）
ZHIPUAI_API_KEY=67a745b60cdc497b8d6c30a75c825950.cC1zFxByOlDyPH7Y
# 或
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

## 3. 启动服务

```bash
npm run start:dev
```

服务将在 `http://localhost:3000` 启动。

## 4. 测试API

### 创建对话

```bash
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -d '{
    "title": "测试对话"
  }'
```

保存返回的 `id` 作为 `CONVERSATION_ID`。

### 发送消息

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "CONVERSATION_ID",
    "message": "你好，请介绍一下自己",
    "model": "GLM-4-Flash"
  }'
```

### 使用Agent

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "CONVERSATION_ID",
    "message": "研究一下人工智能的发展历史",
    "agentId": "research-agent"
  }'
```

### 多Agent协作

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "CONVERSATION_ID",
    "message": "分析这个项目的架构并编写代码示例",
    "agentIds": ["research-agent", "coding-agent"],
    "strategy": "sequential"
  }'
```

## 5. 查看对话历史

```bash
curl http://localhost:3000/api/conversations/CONVERSATION_ID/messages
```

## 功能演示

### 查看所有可用的模型

```bash
curl http://localhost:3000/api/models
```

### 查看所有Agents

```bash
curl http://localhost:3000/api/agents
```

### 查看所有Skills

```bash
curl http://localhost:3000/api/mcp/skills
```

### 查看所有工具

```bash
curl http://localhost:3000/api/mcp/tools
```

## 常见问题

### Q: 如何添加自定义Agent？

A: 使用API创建：

```bash
curl -X POST http://localhost:3000/api/agents \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-agent",
    "name": "我的Agent",
    "description": "Agent描述",
    "model": "gpt-4",
    "systemPrompt": "你是一个专业的助手"
  }'
```

### Q: 如何注册自定义Skill？

A: 在代码中注册（参考 `src/mcp/examples/skills.example.ts`），或通过扩展 `MCPService` 实现动态注册。

### Q: 数据库文件在哪里？

A: SQLite数据库文件 `agent-service.db` 在项目根目录。

### Q: 如何切换数据库？

A: 修改 `src/app.module.ts` 中的 TypeORM 配置，支持 PostgreSQL、MySQL 等。

# 环境变量配置说明

## API Key 配置位置

API Key 需要在项目根目录的 `.env` 文件中配置。

## 配置步骤

### 1. 创建 `.env` 文件

在项目根目录（`agent-service/`）下创建 `.env` 文件：

```bash
cd agent-service
touch .env
```

或者直接复制示例文件：

```bash
cp .env.example .env
```

### 2. 编辑 `.env` 文件

打开 `.env` 文件，填入你的 API Key：

```bash
# 智普AI配置（必需）
ZHIPUAI_API_KEY=your_zhipuai_api_key_here

# Anthropic配置（可选）
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# 服务器配置
PORT=3000
NODE_ENV=development
```

### 3. 获取智普AI API Key

1. 访问 [智谱AI开放平台](https://open.bigmodel.cn/)
2. 注册并登录账号
3. 在控制台中创建API密钥
4. 将密钥复制到 `.env` 文件中的 `ZHIPUAI_API_KEY` 后面

## 代码中如何读取

### 方式1: 通过 ConfigService（推荐）

在 `ModelsService` 中通过 `ConfigService` 读取：

```typescript
// src/models/models.service.ts
apiKey: this.configService.get<string>('ZHIPUAI_API_KEY')
```

### 方式2: 通过 process.env

在适配器中直接读取环境变量：

```typescript
// src/models/adapters/openai.adapter.ts
zhipuAIApiKey: config.apiKey || process.env.ZHIPUAI_API_KEY
```

## 文件位置

```
agent-service/
├── .env              # 你的实际配置文件（不要提交到Git）
├── .env.example      # 配置模板文件（可以提交到Git）
├── src/
└── ...
```

## 安全注意事项

⚠️ **重要**：
- `.env` 文件已添加到 `.gitignore`，不会被提交到Git仓库
- **不要**将包含真实API Key的 `.env` 文件提交到代码仓库
- 如果API Key泄露，请立即在智谱AI平台重新生成新的Key

## 验证配置

配置完成后，启动服务验证：

```bash
npm run start:dev
```

如果看到以下输出，说明配置成功：

```
Agent Service is running on: http://localhost:3000
示例Skills、MCP服务器和Agents已注册
```

如果看到API Key相关的错误，请检查：
1. `.env` 文件是否在项目根目录
2. `ZHIPUAI_API_KEY` 是否正确填写
3. API Key是否有效（可以在智谱AI平台测试）

## 环境变量优先级

代码中读取API Key的优先级：

1. **直接传入的 config.apiKey**（最高优先级）
2. **环境变量 process.env.ZHIPUAI_API_KEY**
3. **ConfigService 读取的 ZHIPUAI_API_KEY**

如果都没有配置，服务启动时会报错。

# 安装说明

## 依赖安装

在启动服务之前，需要安装所有依赖包：

```bash
npm install
```

## 新增依赖

本项目已更新为使用智普AI（ZhipuAI），需要安装以下额外依赖：

```bash
npm install @langchain/community @langchain/core
```

或者直接运行：

```bash
npm install
```

这会自动安装 `package.json` 中列出的所有依赖，包括：
- `@langchain/community`: LangChain 社区集成包，包含智普AI适配器
- `@langchain/core`: LangChain 核心包，包含消息类型等基础功能

## 环境变量配置

创建 `.env` 文件并配置智普AI API密钥：

```bash
ZHIPUAI_API_KEY=your_zhipuai_api_key_here
```

### 获取智普AI API密钥

1. 访问 [智谱AI开放平台](https://open.bigmodel.cn/)
2. 注册并登录账号
3. 在控制台中创建API密钥
4. 将密钥配置到 `.env` 文件中

## 支持的模型

默认支持以下智普AI模型：
- `GLM-4-Flash`: 快速响应模型（推荐）
- `GLM-4`: 标准模型
- `GLM-3-Turbo`: Turbo版本

## 验证安装

安装完成后，运行以下命令验证：

```bash
npm run start:dev
```

如果看到以下输出，说明安装成功：

```
Agent Service is running on: http://localhost:3000
API Documentation: http://localhost:3000/api
示例Skills、MCP服务器和Agents已注册
```

## 常见问题

### Q: 安装依赖时出现错误

A: 确保 Node.js 版本 >= 18，并清除缓存后重试：
```bash
rm -rf node_modules package-lock.json
npm install
```

### Q: 找不到 @langchain/community 模块

A: 确保已安装依赖：
```bash
npm install @langchain/community @langchain/core
```

### Q: API密钥无效

A: 检查 `.env` 文件中的 `ZHIPUAI_API_KEY` 是否正确配置，确保没有多余的空格或引号。

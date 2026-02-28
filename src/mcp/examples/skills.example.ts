/**
 * Skills示例
 * 展示如何注册和使用Skills
 */

import { Skill } from '../../common/interfaces/mcp.interface';

export const exampleSkills: Skill[] = [
  {
    id: 'weather-skill',
    name: '天气查询',
    description: '查询指定城市的天气信息',
    handler: async (params: { city: string }) => {
      // 实际实现中，这里会调用真实的天气API
      return {
        city: params.city,
        temperature: '22°C',
        condition: '晴天',
        humidity: '60%',
      };
    },
    schema: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: '城市名称',
        },
      },
      required: ['city'],
    },
  },
  {
    id: 'calculator-skill',
    name: '计算器',
    description: '执行数学计算',
    handler: async (params: { expression: string }) => {
      try {
        // 注意：实际应用中应该使用安全的表达式求值库
        const result = eval(params.expression);
        return {
          expression: params.expression,
          result,
        };
      } catch (error) {
        return {
          error: '计算失败',
          message: error.message,
        };
      }
    },
    schema: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: '数学表达式，如 "2 + 2"',
        },
      },
      required: ['expression'],
    },
  },
  {
    id: 'web-search-skill',
    name: '网络搜索',
    description: '在网络上搜索信息',
    handler: async (params: { query: string; limit?: number }) => {
      // 实际实现中，这里会调用搜索API
      return {
        query: params.query,
        results: [
          {
            title: '搜索结果1',
            url: 'https://example.com/1',
            snippet: '这是搜索结果1的摘要',
          },
          {
            title: '搜索结果2',
            url: 'https://example.com/2',
            snippet: '这是搜索结果2的摘要',
          },
        ],
      };
    },
    schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: '搜索查询',
        },
        limit: {
          type: 'number',
          description: '返回结果数量限制',
          default: 5,
        },
      },
      required: ['query'],
    },
  },
];

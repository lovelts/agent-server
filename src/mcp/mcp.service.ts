import { Injectable } from '@nestjs/common';
import { MCPServer, MCPTool, MCPRequest, MCPResponse, Skill } from '../common/interfaces/mcp.interface';

@Injectable()
export class MCPService {
  private servers: Map<string, MCPServer> = new Map();
  private skills: Map<string, Skill> = new Map();

  registerServer(server: MCPServer): void {
    this.servers.set(server.name, server);
  }

  getServer(name: string): MCPServer | undefined {
    return this.servers.get(name);
  }

  listServers(): MCPServer[] {
    return Array.from(this.servers.values());
  }

  async callTool(serverName: string, toolName: string, params: any): Promise<any> {
    const server = this.getServer(serverName);
    if (!server) {
      throw new Error(`MCP server ${serverName} not found`);
    }

    const tool = server.tools.find((t) => t.name === toolName);
    if (!tool) {
      throw new Error(`Tool ${toolName} not found in server ${serverName}`);
    }

    // In a real implementation, this would make an actual MCP protocol call
    // For now, we'll simulate it
    return this.executeMCPRequest(serverName, {
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: params,
      },
    });
  }

  private async executeMCPRequest(
    serverName: string,
    request: MCPRequest,
  ): Promise<MCPResponse> {
    // This would typically use stdio, HTTP, or WebSocket to communicate with MCP servers
    // For now, we'll return a mock response
    return {
      result: {
        content: [{ type: 'text', text: `Mock response from ${serverName}` }],
      },
    };
  }

  registerSkill(skill: Skill): void {
    this.skills.set(skill.id, skill);
  }

  getSkill(id: string): Skill | undefined {
    return this.skills.get(id);
  }

  listSkills(): Skill[] {
    return Array.from(this.skills.values());
  }

  async executeSkill(id: string, params: any): Promise<any> {
    const skill = this.getSkill(id);
    if (!skill) {
      throw new Error(`Skill ${id} not found`);
    }
    return skill.handler(params);
  }

  getAvailableTools(): MCPTool[] {
    const tools: MCPTool[] = [];
    this.servers.forEach((server) => {
      tools.push(...server.tools);
    });
    return tools;
  }
}

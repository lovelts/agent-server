export interface MCPServer {
  name: string;
  version: string;
  capabilities: string[];
  tools: MCPTool[];
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
}

export interface MCPRequest {
  method: string;
  params?: any;
}

export interface MCPResponse {
  result?: any;
  error?: {
    code: number;
    message: string;
  };
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  handler: (params: any) => Promise<any>;
  schema: any;
}

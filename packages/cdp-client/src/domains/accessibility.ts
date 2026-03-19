import { CDPConnection } from '../connection';

export interface AXNode {
  nodeId: string;
  ignored: boolean;
  role?: { value: string };
  name?: { value: string };
  value?: { value: string | number };
  description?: { value: string };
  properties?: Array<{ name: string; value: { value: unknown } }>;
  childIds?: string[];
  parentId?: string;
  backendNodeId?: number;
  frameId?: string;
}

export interface AXTree {
  nodes: AXNode[];
  relatedNodes?: AXNode[];
  flags?: number;
}

export class AccessibilityDomain {
  constructor(private connection: CDPConnection) {}

  async getFullAXTree(): Promise<AXTree> {
    return this.connection.send('Accessibility.getFullAXTree') as any;
  }

  async getAXNodeAndAncestors(nodeId: string): Promise<{ nodes: AXNode[] }> {
    return this.connection.send('Accessibility.getAXNodeAndAncestors', { nodeId }) as any;
  }

  async getChildAXNodes(nodeId: string): Promise<AXTree> {
    return this.connection.send('Accessibility.getChildAXNodes', { nodeId }) as any;
  }

  async queryAXTree(backendNodeId: number): Promise<{ nodes: AXNode[] }> {
    return this.connection.send('Accessibility.queryAXTree', { backendNodeId }) as any;
  }
}

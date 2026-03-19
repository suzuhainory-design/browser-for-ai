import { CDPConnection } from '../connection';

export interface DOMNode {
  nodeId: number;
  nodeType: number;
  nodeName: string;
  localName: string;
  nodeValue: string;
  attributes?: string[];
  childNodeCount?: number;
  children?: DOMNode[];
  backendNodeId: number;
  parentId?: number;
}

export interface BoxModel {
  content: number[];
  padding: number[];
  border: number[];
  margin: number[];
  width: number;
  height: number;
}

export class DOMDomain {
  constructor(private connection: CDPConnection) {}

  async getDocument(depth: number = -1, pierce: boolean = true): Promise<DOMNode> {
    const result = await this.connection.send('DOM.getDocument', { depth, pierce });
    return (result as any).root as DOMNode;
  }

  async getBoxModel(nodeId: number): Promise<BoxModel | null> {
    try {
      const result = await this.connection.send('DOM.getBoxModel', { nodeId });
      return (result as any).model as BoxModel;
    } catch {
      return null;
    }
  }

  async describeNode(nodeId: number, depth: number = 0): Promise<DOMNode> {
    const result = await this.connection.send('DOM.describeNode', { nodeId, depth });
    return (result as any).node as DOMNode;
  }

  async performSearch(query: string): Promise<{ resultCount: number; searchId: string }> {
    const result = await this.connection.send('DOM.performSearch', { query });
    return result as any;
  }

  async getSearchResults(searchId: string, fromIndex: number, toIndex: number): Promise<{ nodeIds: number[] }> {
    const result = await this.connection.send('DOM.getSearchResults', { searchId, fromIndex, toIndex });
    return result as any;
  }

  async resolveNode(backendNodeId: number): Promise<{ objectId: string }> {
    const result = await this.connection.send('DOM.resolveNode', { backendNodeId });
    return result as any;
  }
}

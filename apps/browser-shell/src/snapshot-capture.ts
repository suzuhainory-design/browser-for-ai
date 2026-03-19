import { CDPBridge } from './cdp-bridge';
import { PageGraph, PageNode, PageEdge, NodeType, ActionType, BoundingBox } from '@mimo/shared';
import { v4 as uuidv4 } from 'uuid';

export class SnapshotCapture {
  constructor(private cdpBridge: CDPBridge) {}

  async capture(): Promise<PageGraph> {
    const pageInfo = await this.cdpBridge.getPageInfo();

    // Get DOM tree
    const dom = this.cdpBridge.getDOM();
    const document = await dom.getDocument(-1, true);

    // Get accessibility tree
    const ax = this.cdpBridge.getAccessibility();
    const axTree = await ax.getFullAXTree();

    // Get layout metrics
    const page = this.cdpBridge.getPage();
    const layoutMetrics = await page.getLayoutMetrics();

    // Build PageGraph from raw data
    const nodes: PageNode[] = [];
    const edges: PageEdge[] = [];

    // Process DOM nodes to extract interactive elements
    this.processDOMNode(document, nodes, edges, dom);

    // Enrich with accessibility data
    this.enrichWithAXTree(nodes, axTree);

    const graph: PageGraph = {
      id: uuidv4(),
      url: pageInfo.url,
      title: pageInfo.title,
      timestamp: new Date().toISOString(),
      nodes,
      edges,
      metadata: {
        viewportWidth: layoutMetrics.cssLayoutViewport?.layoutViewport?.clientWidth || 1280,
        viewportHeight: layoutMetrics.cssLayoutViewport?.layoutViewport?.clientHeight || 800,
        scrollX: layoutMetrics.cssLayoutViewport?.layoutViewport?.pageX || 0,
        scrollY: layoutMetrics.cssLayoutViewport?.layoutViewport?.pageY || 0,
        documentWidth: layoutMetrics.cssContentSize?.width || 1280,
        documentHeight: layoutMetrics.cssContentSize?.height || 800,
        iframeCount: 0,
        formCount: nodes.filter((n) => n.type === 'form').length,
        inputCount: nodes.filter((n) => n.type.startsWith('input')).length,
      },
    };

    return graph;
  }

  private processDOMNode(
    node: any,
    nodes: PageNode[],
    edges: PageEdge[],
    dom: any,
    parentId?: string
  ): void {
    if (!node) return;

    const tagName = (node.nodeName || '').toLowerCase();
    const isInteractive = this.isInteractiveElement(tagName, node.attributes);

    if (isInteractive) {
      const pageNode = this.createPageNode(node, tagName);
      if (pageNode) {
        nodes.push(pageNode);

        if (parentId) {
          edges.push({
            sourceId: parentId,
            targetId: pageNode.id,
            relationship: 'contains',
          });
        }
      }
    }

    // Process children
    if (node.children) {
      const effectiveParentId = isInteractive ? nodes[nodes.length - 1]?.id : parentId;
      for (const child of node.children) {
        this.processDOMNode(child, nodes, edges, dom, effectiveParentId);
      }
    }
  }

  private isInteractiveElement(tagName: string, attributes?: string[]): boolean {
    const interactiveTags = ['a', 'button', 'input', 'select', 'textarea', 'label', 'form', 'img', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'td', 'th', 'tr', 'nav', 'dialog', 'menu', 'tab'];
    if (interactiveTags.includes(tagName)) return true;

    // Check for role attribute
    if (attributes) {
      const roleIndex = attributes.indexOf('role');
      if (roleIndex !== -1 && roleIndex + 1 < attributes.length) {
        const role = attributes[roleIndex + 1];
        const interactiveRoles = ['button', 'link', 'textbox', 'checkbox', 'radio', 'combobox', 'menuitem', 'tab', 'menu'];
        if (interactiveRoles.includes(role)) return true;
      }

      // Check for tabindex
      const tabIndexIndex = attributes.indexOf('tabindex');
      if (tabIndexIndex !== -1) return true;
    }

    return false;
  }

  private createPageNode(node: any, tagName: string): PageNode | null {
    const attrs = this.parseAttributes(node.attributes || []);
    const nodeId = attrs['data-mimo-id'] || attrs['id'] || attrs['name'] || `node_${node.backendNodeId || Math.random().toString(36).substr(2, 9)}`;

    const nodeType = this.classifyNode(tagName, attrs);
    const validActions = this.getValidActions(nodeType, attrs);

    return {
      id: nodeId,
      type: nodeType,
      tag: tagName,
      role: attrs['role'],
      label: this.findLabel(node, attrs),
      text: node.nodeValue || undefined,
      placeholder: attrs['placeholder'],
      name: attrs['name'],
      value: attrs['value'],
      checked: attrs['checked'] === 'true' || attrs['checked'] === '',
      disabled: attrs['disabled'] !== undefined,
      href: attrs['href'],
      src: attrs['src'],
      bbox: { x: 0, y: 0, width: 0, height: 0 }, // Will be enriched
      validActions,
      attributes: attrs,
    };
  }

  private parseAttributes(attrArray: string[]): Record<string, string> {
    const attrs: Record<string, string> = {};
    for (let i = 0; i < attrArray.length; i += 2) {
      attrs[attrArray[i]] = attrArray[i + 1] || '';
    }
    return attrs;
  }

  private findLabel(node: any, attrs: Record<string, string>): string | undefined {
    // Check aria-label first
    if (attrs['aria-label']) return attrs['aria-label'];
    // Check title
    if (attrs['title']) return attrs['title'];
    // Check alt for images
    if (attrs['alt']) return attrs['alt'];
    return undefined;
  }

  private classifyNode(tagName: string, attrs: Record<string, string>): NodeType {
    const type = attrs['type']?.toLowerCase() || '';
    const role = attrs['role']?.toLowerCase() || '';

    switch (tagName) {
      case 'a':
        return 'link';
      case 'button':
        return 'button';
      case 'input':
        if (type === 'password') return 'input_password';
        if (type === 'search') return 'input_search';
        if (type === 'number') return 'input_number';
        if (type === 'email') return 'input_email';
        if (type === 'checkbox') return 'checkbox';
        if (type === 'radio') return 'radio';
        if (type === 'file') return 'file_upload';
        return 'input_text';
      case 'select':
        return 'select';
      case 'textarea':
        return 'textarea';
      case 'img':
        return 'image';
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
        return 'heading';
      case 'p':
        return 'paragraph';
      case 'ul': case 'ol': case 'dl':
        return 'list';
      case 'table': case 'thead': case 'tbody':
        return 'table';
      case 'form':
        return 'form';
      case 'nav':
        return 'navigation';
      case 'dialog':
        return 'dialog';
      case 'tab': case '[role=tab]':
        return 'tab';
      case 'menu': case '[role=menu]':
        return 'menu';
      case 'menuitem': case '[role=menuitem]':
        return 'menuitem';
      default:
        if (role === 'button') return 'button';
        if (role === 'link') return 'link';
        if (role === 'textbox') return 'input_text';
        if (role === 'checkbox') return 'checkbox';
        if (role === 'radio') return 'radio';
        if (role === 'combobox') return 'select';
        if (role === 'menuitem') return 'menuitem';
        if (role === 'tab') return 'tab';
        if (role === 'menu') return 'menu';
        if (attrs['tabindex'] !== undefined) return 'button';
        return 'container';
    }
  }

  private getValidActions(nodeType: NodeType, attrs: Record<string, string>): ActionType[] {
    const actions: ActionType[] = [];

    switch (nodeType) {
      case 'link':
        actions.push('click', 'extract');
        break;
      case 'button':
        actions.push('click', 'extract');
        break;
      case 'input_text':
      case 'input_search':
      case 'input_number':
      case 'input_email':
      case 'textarea':
        actions.push('type', 'click', 'extract');
        break;
      case 'input_password':
        actions.push('type', 'click');
        break;
      case 'select':
        actions.push('select', 'click', 'extract');
        break;
      case 'checkbox':
        actions.push('check', 'uncheck', 'click', 'extract');
        break;
      case 'radio':
        actions.push('click', 'extract');
        break;
      case 'file_upload':
        actions.push('click');
        break;
      case 'image':
        actions.push('extract');
        break;
      case 'heading':
      case 'paragraph':
      case 'list':
      case 'table':
        actions.push('extract');
        break;
      default:
        actions.push('extract');
    }

    return actions;
  }

  private enrichWithAXTree(nodes: PageNode[], axTree: any): void {
    if (!axTree?.nodes) return;

    for (const axNode of axTree.nodes) {
      if (!axNode.backendNodeId) continue;

      // Find matching page node and enrich with AX data
      const matchingNode = nodes.find((n) => n.id.includes(String(axNode.backendNodeId)));
      if (matchingNode) {
        if (axNode.role?.value && !matchingNode.role) {
          matchingNode.role = axNode.role.value;
        }
        if (axNode.name?.value && !matchingNode.label) {
          matchingNode.label = axNode.name.value;
        }
        if (axNode.value?.value !== undefined) {
          matchingNode.value = String(axNode.value.value);
        }
      }
    }
  }

  async captureScreenshot(): Promise<string> {
    const page = this.cdpBridge.getPage();
    const result = await page.captureScreenshot('png', 80);
    return result.data;
  }
}

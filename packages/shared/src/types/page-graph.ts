import { ActionType } from './actions';

/** Represents a node (interactive element) on a web page */
export interface PageNode {
  id: string;
  type: NodeType;
  tag: string;
  role?: string;
  label?: string;
  text?: string;
  placeholder?: string;
  name?: string;
  value?: string;
  checked?: boolean;
  disabled?: boolean;
  href?: string;
  src?: string;
  bbox: BoundingBox;
  validActions: ActionType[];
  attributes: Record<string, string>;
  iframeId?: string;
}

/** Bounding box for an element */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Types of page nodes */
export type NodeType =
  | 'link'
  | 'button'
  | 'input_text'
  | 'input_password'
  | 'input_search'
  | 'input_number'
  | 'input_email'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'file_upload'
  | 'image'
  | 'heading'
  | 'paragraph'
  | 'list'
  | 'table'
  | 'form'
  | 'container'
  | 'navigation'
  | 'dialog'
  | 'tab'
  | 'menu'
  | 'menuitem'
  | 'unknown';

/** Represents a relationship between two nodes */
export interface PageEdge {
  sourceId: string;
  targetId: string;
  relationship: EdgeRelationship;
}

export type EdgeRelationship =
  | 'contains'
  | 'label_for'
  | 'next'
  | 'prev'
  | 'form_field'
  | 'submit_button';

/** Full semantic representation of a page */
export interface PageGraph {
  id: string;
  url: string;
  title: string;
  timestamp: string;
  nodes: PageNode[];
  edges: PageEdge[];
  metadata: PageMetadata;
}

export interface PageMetadata {
  viewportWidth: number;
  viewportHeight: number;
  scrollX: number;
  scrollY: number;
  documentWidth: number;
  documentHeight: number;
  iframeCount: number;
  formCount: number;
  inputCount: number;
}

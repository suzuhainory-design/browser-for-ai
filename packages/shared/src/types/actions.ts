/** Allowed action types */
export type ActionType =
  | 'navigate'
  | 'click'
  | 'type'
  | 'select'
  | 'check'
  | 'uncheck'
  | 'wait_for'
  | 'extract';

/** An action to execute on the page */
export interface Action {
  type: ActionType;
  target?: string; // nodeId from PageGraph
  params?: ActionParams;
}

export interface ActionParams {
  // type action
  text?: string;
  clearFirst?: boolean;

  // select action
  option?: string;
  optionValue?: string;

  // navigate action
  url?: string;

  // wait_for action
  condition?: WaitCondition;
  timeout?: number;

  // extract action
  extractType?: 'text' | 'html' | 'attribute' | 'screenshot';
  attribute?: string;
  selector?: string;

  // click action
  doubleClick?: boolean;
}

export interface WaitCondition {
  type: 'node_visible' | 'node_hidden' | 'url_contains' | 'text_contains' | 'network_idle';
  target?: string; // nodeId
  value?: string;
}

/** Result of executing an action */
export interface ActionResult {
  action: Action;
  success: boolean;
  error?: ActionError;
  duration: number;
  timestamp: string;
  snapshot?: {
    url: string;
    title: string;
  };
  extractedValue?: unknown;
  screenshotPath?: string;
}

export interface ActionError {
  code: ActionErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export type ActionErrorCode =
  | 'ELEMENT_NOT_FOUND'
  | 'ELEMENT_NOT_INTERACTABLE'
  | 'NAVIGATION_TIMEOUT'
  | 'ACTION_TIMEOUT'
  | 'INVALID_PARAMS'
  | 'EXECUTION_FAILED'
  | 'PAGE_CRASHED';

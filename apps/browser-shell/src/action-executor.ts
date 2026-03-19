import { CDPBridge } from './cdp-bridge';
import { Action, ActionResult, ActionError, ActionErrorCode } from '@mimo/shared';

export class ActionExecutor {
  constructor(private cdpBridge: CDPBridge) {}

  async navigate(url: string): Promise<ActionResult> {
    const startTime = Date.now();
    try {
      const page = this.cdpBridge.getPage();
      await page.navigate(url);

      // Wait for page to load
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const pageInfo = await this.cdpBridge.getPageInfo();

      return {
        action: { type: 'navigate', params: { url } },
        success: true,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        snapshot: pageInfo,
      };
    } catch (error: any) {
      return this.createErrorResult(
        { type: 'navigate', params: { url } },
        'NAVIGATION_TIMEOUT',
        error.message,
        startTime
      );
    }
  }

  async execute(action: Action): Promise<ActionResult> {
    const startTime = Date.now();

    if (this.cdpBridge.isHumanMode()) {
      return this.createErrorResult(
        action,
        'EXECUTION_FAILED',
        'Cannot execute actions in human takeover mode',
        startTime
      );
    }

    try {
      switch (action.type) {
        case 'click':
          return await this.executeClick(action, startTime);
        case 'type':
          return await this.executeType(action, startTime);
        case 'select':
          return await this.executeSelect(action, startTime);
        case 'check':
        case 'uncheck':
          return await this.executeCheck(action, startTime);
        case 'navigate':
          return await this.navigate(action.params?.url || '');
        case 'wait_for':
          return await this.executeWaitFor(action, startTime);
        case 'extract':
          return await this.executeExtract(action, startTime);
        default:
          return this.createErrorResult(
            action,
            'INVALID_PARAMS',
            `Unknown action type: ${action.type}`,
            startTime
          );
      }
    } catch (error: any) {
      return this.createErrorResult(
        action,
        'EXECUTION_FAILED',
        error.message,
        startTime
      );
    }
  }

  private async executeClick(action: Action, startTime: number): Promise<ActionResult> {
    const runtime = this.cdpBridge.getRuntime();
    const target = action.target;

    if (!target) {
      return this.createErrorResult(action, 'INVALID_PARAMS', 'No target specified', startTime);
    }

    // Use CDP to click the element by finding it via the target nodeId
    const result = await runtime.evaluate(`
      (function() {
        const element = document.querySelector('[data-mimo-id="${target}"]') ||
                        document.querySelector('#${target}') ||
                        document.querySelector('[name="${target}"]');
        if (!element) {
          return JSON.stringify({ error: 'Element not found', selector: '${target}' });
        }
        element.scrollIntoView({ block: 'center' });
        element.click();
        return JSON.stringify({ success: true });
      })()
    `);

    const clickResult = JSON.parse((result.result.value as string) || '{}');
    if (clickResult.error) {
      return this.createErrorResult(action, 'ELEMENT_NOT_FOUND', clickResult.error, startTime);
    }

    const pageInfo = await this.cdpBridge.getPageInfo();
    return {
      action,
      success: true,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      snapshot: pageInfo,
    };
  }

  private async executeType(action: Action, startTime: number): Promise<ActionResult> {
    const runtime = this.cdpBridge.getRuntime();
    const target = action.target;
    const text = action.params?.text || '';

    if (!target) {
      return this.createErrorResult(action, 'INVALID_PARAMS', 'No target specified', startTime);
    }

    const result = await runtime.evaluate(`
      (function() {
        const element = document.querySelector('[data-mimo-id="${target}"]') ||
                        document.querySelector('#${target}') ||
                        document.querySelector('[name="${target}"]');
        if (!element) {
          return JSON.stringify({ error: 'Element not found' });
        }
        element.scrollIntoView({ block: 'center' });
        element.focus();
        ${action.params?.clearFirst !== false ? "element.value = '';" : ''}
        element.value = ${JSON.stringify(text)};
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return JSON.stringify({ success: true });
      })()
    `);

    const typeResult = JSON.parse((result.result.value as string) || '{}');
    if (typeResult.error) {
      return this.createErrorResult(action, 'ELEMENT_NOT_FOUND', typeResult.error, startTime);
    }

    const pageInfo = await this.cdpBridge.getPageInfo();
    return {
      action,
      success: true,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      snapshot: pageInfo,
    };
  }

  private async executeSelect(action: Action, startTime: number): Promise<ActionResult> {
    const runtime = this.cdpBridge.getRuntime();
    const target = action.target;
    const optionValue = action.params?.optionValue || action.params?.option || '';

    if (!target) {
      return this.createErrorResult(action, 'INVALID_PARAMS', 'No target specified', startTime);
    }

    const result = await runtime.evaluate(`
      (function() {
        const element = document.querySelector('[data-mimo-id="${target}"]') ||
                        document.querySelector('#${target}') ||
                        document.querySelector('[name="${target}"]');
        if (!element || element.tagName !== 'SELECT') {
          return JSON.stringify({ error: 'Select element not found' });
        }
        element.value = ${JSON.stringify(optionValue)};
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return JSON.stringify({ success: true, value: element.value });
      })()
    `);

    const selectResult = JSON.parse((result.result.value as string) || '{}');
    if (selectResult.error) {
      return this.createErrorResult(action, 'ELEMENT_NOT_FOUND', selectResult.error, startTime);
    }

    const pageInfo = await this.cdpBridge.getPageInfo();
    return {
      action,
      success: true,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      snapshot: pageInfo,
    };
  }

  private async executeCheck(action: Action, startTime: number): Promise<ActionResult> {
    const runtime = this.cdpBridge.getRuntime();
    const target = action.target;
    const shouldBeChecked = action.type === 'check';

    if (!target) {
      return this.createErrorResult(action, 'INVALID_PARAMS', 'No target specified', startTime);
    }

    const result = await runtime.evaluate(`
      (function() {
        const element = document.querySelector('[data-mimo-id="${target}"]') ||
                        document.querySelector('#${target}') ||
                        document.querySelector('[name="${target}"]');
        if (!element || element.type !== 'checkbox') {
          return JSON.stringify({ error: 'Checkbox not found' });
        }
        element.checked = ${shouldBeChecked};
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return JSON.stringify({ success: true, checked: element.checked });
      })()
    `);

    const checkResult = JSON.parse((result.result.value as string) || '{}');
    if (checkResult.error) {
      return this.createErrorResult(action, 'ELEMENT_NOT_FOUND', checkResult.error, startTime);
    }

    const pageInfo = await this.cdpBridge.getPageInfo();
    return {
      action,
      success: true,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      snapshot: pageInfo,
    };
  }

  private async executeWaitFor(action: Action, startTime: number): Promise<ActionResult> {
    const condition = action.params?.condition;
    const timeout = action.params?.timeout || 10000;

    if (!condition) {
      return this.createErrorResult(action, 'INVALID_PARAMS', 'No wait condition specified', startTime);
    }

    const runtime = this.cdpBridge.getRuntime();
    const startTimeMs = Date.now();

    while (Date.now() - startTimeMs < timeout) {
      let checkExpression = '';

      switch (condition.type) {
        case 'node_visible':
          checkExpression = `
            !!document.querySelector('[data-mimo-id="${condition.target}"]') &&
            document.querySelector('[data-mimo-id="${condition.target}"]').offsetParent !== null
          `;
          break;
        case 'node_hidden':
          checkExpression = `
            !document.querySelector('[data-mimo-id="${condition.target}"]') ||
            document.querySelector('[data-mimo-id="${condition.target}"]').offsetParent === null
          `;
          break;
        case 'url_contains':
          checkExpression = `window.location.href.includes(${JSON.stringify(condition.value)})`;
          break;
        case 'text_contains':
          checkExpression = `document.body.innerText.includes(${JSON.stringify(condition.value)})`;
          break;
        case 'network_idle':
          checkExpression = `true`; // Simplified - always true after short delay
          break;
        default:
          return this.createErrorResult(action, 'INVALID_PARAMS', 'Unknown wait condition', startTime);
      }

      const result = await runtime.evaluate(checkExpression);
      if (result.result.value === true) {
        const pageInfo = await this.cdpBridge.getPageInfo();
        return {
          action,
          success: true,
          duration: Date.now() - startTime,
          timestamp: new Date().toISOString(),
          snapshot: pageInfo,
        };
      }

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return this.createErrorResult(action, 'ACTION_TIMEOUT', 'Wait condition not met within timeout', startTime);
  }

  private async executeExtract(action: Action, startTime: number): Promise<ActionResult> {
    const runtime = this.cdpBridge.getRuntime();
    const extractType = action.params?.extractType || 'text';
    const selector = action.params?.selector || action.target || '';

    let expression = '';
    switch (extractType) {
      case 'text':
        expression = `document.querySelector(${JSON.stringify(selector)})?.innerText || ''`;
        break;
      case 'html':
        expression = `document.querySelector(${JSON.stringify(selector)})?.innerHTML || ''`;
        break;
      case 'attribute':
        expression = `document.querySelector(${JSON.stringify(selector)})?.getAttribute(${JSON.stringify(action.params?.attribute || 'value')}) || ''`;
        break;
      default:
        expression = `document.body.innerText`;
    }

    const result = await runtime.evaluate(expression);
    const pageInfo = await this.cdpBridge.getPageInfo();

    return {
      action,
      success: true,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      snapshot: pageInfo,
      extractedValue: result.result.value,
    };
  }

  private createErrorResult(
    action: Action,
    code: ActionErrorCode,
    message: string,
    startTime: number
  ): ActionResult {
    return {
      action,
      success: false,
      error: { code, message },
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

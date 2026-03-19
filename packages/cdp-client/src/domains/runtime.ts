import { CDPConnection } from '../connection';

export interface RemoteObject {
  type: string;
  subtype?: string;
  className?: string;
  value?: unknown;
  description?: string;
  objectId?: string;
}

export interface ExceptionDetails {
  text: string;
  exceptionId: number;
  exceptionDetails?: {
    text: string;
    description?: string;
  };
}

export class RuntimeDomain {
  constructor(private connection: CDPConnection) {}

  async evaluate(expression: string, returnByValue: boolean = true): Promise<{
    result: RemoteObject;
    exceptionDetails?: ExceptionDetails;
  }> {
    return this.connection.send('Runtime.evaluate', {
      expression,
      returnByValue,
      awaitPromise: true,
    }) as any;
  }

  async callFunctionOn(objectId: string, functionDeclaration: string, returnByValue: boolean = true): Promise<{
    result: RemoteObject;
  }> {
    return this.connection.send('Runtime.callFunctionOn', {
      objectId,
      functionDeclaration,
      returnByValue,
    }) as any;
  }

  async getProperties(objectId: string): Promise<{
    result: Array<{ name: string; value: RemoteObject }>;
  }> {
    return this.connection.send('Runtime.getProperties', { objectId }) as any;
  }

  async releaseObject(objectId: string): Promise<void> {
    await this.connection.send('Runtime.releaseObject', { objectId });
  }
}

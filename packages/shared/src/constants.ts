export const DEFAULT_TIMEOUT = 30000; // 30 seconds
export const NAVIGATION_TIMEOUT = 60000; // 60 seconds
export const SNAPSHOT_TIMEOUT = 10000; // 10 seconds

export const HIGH_RISK_ACTIONS = ['delete', 'payment', 'refund', 'send', 'publish', 'bulk_modify'];

export const ACTION_DESCRIPTIONS: Record<string, string> = {
  navigate: 'Navigate to URL',
  click: 'Click element',
  type: 'Type text into input',
  select: 'Select option from dropdown',
  check: 'Check checkbox',
  uncheck: 'Uncheck checkbox',
  wait_for: 'Wait for condition',
  extract: 'Extract data from page',
};

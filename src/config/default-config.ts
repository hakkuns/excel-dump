import type { AppConfig } from '../types/index.js';

/**
 * デフォルト設定
 */
export const DEFAULT_CONFIG: AppConfig = {
  template: {
    enabled: false,
    filePath: '',
    placeholderPattern: '{{([^}]+)}}',
    multiRowMode: false,
  },
  output: {
    preserveTemplateSheets: true,
  },
};

/**
 * デフォルトのプレースホルダーパターン
 */
export const DEFAULT_PLACEHOLDER_PATTERN = /\{\{([^}]+)\}\}/g;

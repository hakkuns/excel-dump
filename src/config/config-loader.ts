import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import { homedir } from 'os';
import type { AppConfig } from '../types/index.js';
import { DEFAULT_CONFIG } from './default-config.js';

/**
 * 設定ファイルを読み込む
 * @param configPath 設定ファイルパス（省略時は自動検索）
 * @returns 設定オブジェクト、または null
 */
export function loadConfig(configPath?: string): AppConfig | null {
  let configFilePath: string | null = null;

  if (configPath) {
    // 明示的に指定された場合
    configFilePath = path.resolve(configPath);
  } else {
    // 自動検索
    configFilePath = findConfigFile();
  }

  if (!configFilePath) {
    return null;
  }

  try {
    const configContent = readFileSync(configFilePath, 'utf-8');
    const config = JSON.parse(configContent);

    if (!validateConfig(config)) {
      throw new Error('Invalid config format');
    }

    // デフォルト値とマージ
    const mergedConfig = mergeConfig(DEFAULT_CONFIG, config);

    // テンプレートファイルパスを解決
    if (mergedConfig.template?.filePath) {
      mergedConfig.template.filePath = resolveTemplatePath(
        mergedConfig.template.filePath,
        path.dirname(configFilePath)
      );
    }

    return mergedConfig;
  } catch (error) {
    throw new Error(`Failed to load config file: ${(error as Error).message}`);
  }
}

/**
 * 設定ファイルを検索
 * @returns 設定ファイルパス、または null
 */
export function findConfigFile(): string | null {
  const configFileName = '.excel-dump.config.json';

  // 優先順位順に検索
  const searchPaths = [
    // 1. プロジェクトルート (カレントディレクトリ)
    path.join(process.cwd(), configFileName),
    // 2. ホームディレクトリ
    path.join(homedir(), configFileName),
  ];

  for (const searchPath of searchPaths) {
    if (existsSync(searchPath)) {
      return searchPath;
    }
  }

  return null;
}

/**
 * 設定の妥当性を検証
 * @param config 設定オブジェクト
 * @returns 有効な場合 true
 */
export function validateConfig(config: any): boolean {
  if (typeof config !== 'object' || config === null) {
    return false;
  }

  // template設定が存在する場合のチェック
  if (config.template) {
    if (typeof config.template !== 'object') {
      return false;
    }

    // enabled と filePath は必須
    if (typeof config.template.enabled !== 'boolean') {
      return false;
    }

    if (config.template.enabled && typeof config.template.filePath !== 'string') {
      return false;
    }

    // オプションフィールドのチェック
    if (config.template.sheetName !== undefined && typeof config.template.sheetName !== 'string') {
      return false;
    }

    if (config.template.dataStartRow !== undefined && typeof config.template.dataStartRow !== 'number') {
      return false;
    }

    if (config.template.placeholderPattern !== undefined && typeof config.template.placeholderPattern !== 'string') {
      return false;
    }
  }

  // output設定のチェック
  if (config.output) {
    if (typeof config.output !== 'object') {
      return false;
    }

    if (config.output.preserveTemplateSheets !== undefined && typeof config.output.preserveTemplateSheets !== 'boolean') {
      return false;
    }
  }

  return true;
}

/**
 * テンプレートファイルパスを解決
 * @param templatePath テンプレートファイルパス
 * @param configDir 設定ファイルのディレクトリ
 * @returns 絶対パス
 */
export function resolveTemplatePath(templatePath: string, configDir: string): string {
  if (path.isAbsolute(templatePath)) {
    return templatePath;
  }

  // 相対パスの場合、設定ファイルのディレクトリからの相対パスとして解決
  return path.resolve(configDir, templatePath);
}

/**
 * デフォルト設定とユーザー設定をマージ
 * @param defaultConfig デフォルト設定
 * @param userConfig ユーザー設定
 * @returns マージされた設定
 */
function mergeConfig(defaultConfig: AppConfig, userConfig: Partial<AppConfig>): AppConfig {
  return {
    template: {
      ...defaultConfig.template,
      ...userConfig.template,
    },
    output: {
      ...defaultConfig.output,
      ...userConfig.output,
    },
  };
}

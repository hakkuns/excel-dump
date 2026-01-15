import { existsSync, statSync } from 'fs';
import { glob } from 'glob';
import * as path from 'path';

/**
 * ファイルが存在するかチェック
 */
export function fileExists(filePath: string): boolean {
  return existsSync(filePath);
}

/**
 * ファイルかディレクトリかを判定
 */
export function isFile(filePath: string): boolean {
  try {
    const stats = statSync(filePath);
    return stats.isFile();
  } catch (error) {
    return false;
  }
}

/**
 * Javaファイルかどうかをチェック
 */
export function isJavaFile(filePath: string): boolean {
  return filePath.endsWith('.java');
}

/**
 * glob パターンからファイルリストを取得
 * @param patterns glob パターンの配列
 * @returns ファイルパスの配列
 */
export async function resolveFiles(patterns: string[]): Promise<string[]> {
  const allFiles: string[] = [];

  for (const pattern of patterns) {
    // glob パターンの場合
    if (pattern.includes('*') || pattern.includes('?')) {
      const files = await glob(pattern, {
        absolute: true,
        nodir: true,
      });
      allFiles.push(...files);
    } else {
      // 通常のファイルパスの場合
      const absolutePath = path.resolve(pattern);
      if (fileExists(absolutePath) && isFile(absolutePath)) {
        allFiles.push(absolutePath);
      }
    }
  }

  // Javaファイルのみをフィルタリング
  return allFiles.filter(isJavaFile);
}

/**
 * 出力ファイルパスの妥当性をチェック
 */
export function validateOutputPath(outputPath: string): boolean {
  // .xlsx で終わっているかチェック
  if (!outputPath.endsWith('.xlsx')) {
    return false;
  }

  // ディレクトリ部分が存在するかチェック
  const dir = path.dirname(outputPath);
  if (dir !== '.' && !existsSync(dir)) {
    return false;
  }

  return true;
}

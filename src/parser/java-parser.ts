import { readFileSync } from 'fs';
import { parse } from 'java-parser';
import type { TestClass } from '../types/index.js';

/**
 * Javaファイルをパースして基本情報を抽出
 * @param filePath Javaファイルのパス
 * @returns パース結果（TestClassまたはnull）
 */
export function parseJavaFile(filePath: string): TestClass | null {
  try {
    // ファイルを読み込み
    const sourceCode = readFileSync(filePath, 'utf-8');

    // java-parserでASTに変換
    const cst = parse(sourceCode);

    // パッケージ名を抽出
    const packageName = extractPackageName(cst, sourceCode);

    // クラス名とクラスレベルアノテーションを抽出
    const classInfo = extractClassInfo(cst, sourceCode);

    if (!classInfo) {
      return null;
    }

    return {
      fileName: filePath.split('/').pop() || filePath,
      packageName,
      className: classInfo.className,
      classAnnotations: classInfo.annotations,
      methods: [], // メソッドはtest-extractor.tsで抽出
    };
  } catch (error) {
    console.error(`Failed to parse ${filePath}:`, error);
    return null;
  }
}

/**
 * ASTからパッケージ名を抽出
 */
function extractPackageName(cst: any, sourceCode: string): string {
  try {
    const packageDeclaration = cst.children?.ordinaryCompilationUnit?.[0]?.children?.packageDeclaration;
    if (packageDeclaration && packageDeclaration.length > 0) {
      const packageNode = packageDeclaration[0];
      const identifiers = packageNode.children?.Identifier;
      if (identifiers && identifiers.length > 0) {
        return identifiers.map((id: any) => id.image).join('.');
      }
    }
  } catch (error) {
    // パッケージ宣言がない場合もあるため、エラーは無視
  }
  return '';
}

/**
 * ASTからクラス名とアノテーションを抽出
 */
function extractClassInfo(cst: any, sourceCode: string): { className: string; annotations: string[] } | null {
  try {
    const typeDeclarations = cst.children?.ordinaryCompilationUnit?.[0]?.children?.typeDeclaration;

    if (!typeDeclarations || typeDeclarations.length === 0) {
      return null;
    }

    // 最初のクラス宣言を取得
    const typeDeclaration = typeDeclarations[0];
    const classDeclaration = typeDeclaration.children?.classDeclaration?.[0];

    if (!classDeclaration) {
      return null;
    }

    // クラス名を取得
    const className = classDeclaration.children?.normalClassDeclaration?.[0]?.children?.typeIdentifier?.[0]?.children?.Identifier?.[0]?.image;

    if (!className) {
      return null;
    }

    // アノテーションを抽出
    const annotations = extractAnnotations(typeDeclaration);

    return {
      className,
      annotations,
    };
  } catch (error) {
    console.error('Failed to extract class info:', error);
    return null;
  }
}

/**
 * ノードからアノテーションを抽出
 */
function extractAnnotations(node: any): string[] {
  const annotations: string[] = [];

  try {
    const modifiers = node.children?.classModifier;
    if (modifiers) {
      for (const modifier of modifiers) {
        const annotation = modifier.children?.annotation?.[0];
        if (annotation) {
          const annotationName = extractAnnotationName(annotation);
          if (annotationName) {
            annotations.push(annotationName);
          }
        }
      }
    }
  } catch (error) {
    // アノテーションがない場合もあるため、エラーは無視
  }

  return annotations;
}

/**
 * アノテーションノードから名前を抽出
 */
function extractAnnotationName(annotation: any): string | null {
  try {
    const typeName = annotation.children?.typeName?.[0] || annotation.children?.normalAnnotation?.[0]?.children?.typeName?.[0];
    if (typeName) {
      const identifiers = typeName.children?.Identifier;
      if (identifiers && identifiers.length > 0) {
        return '@' + identifiers.map((id: any) => id.image).join('.');
      }
    }
  } catch (error) {
    // エラーは無視
  }
  return null;
}

/**
 * ASTオブジェクト全体を返す（テスト抽出器で使用）
 * @param filePath Javaファイルのパス
 * @returns ASTとソースコード
 */
export function parseJavaFileForExtraction(filePath: string): { cst: any; sourceCode: string } | null {
  try {
    const sourceCode = readFileSync(filePath, 'utf-8');
    const cst = parse(sourceCode);
    return { cst, sourceCode };
  } catch (error) {
    console.error(`Failed to parse ${filePath}:`, error);
    return null;
  }
}

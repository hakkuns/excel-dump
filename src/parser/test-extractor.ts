import type { TestMethod, TestClass } from '../types/index.js';
import { parseJavaFile, parseJavaFileForExtraction } from './java-parser.js';

/**
 * Javaテストファイルからテストメソッドを抽出
 * @param filePath Javaファイルのパス
 * @returns TestClass（テストメソッドを含む）またはnull
 */
export function extractTestMethods(filePath: string): TestClass | null {
  // まず基本情報を取得
  const testClass = parseJavaFile(filePath);
  if (!testClass) {
    return null;
  }

  // ASTとソースコードを取得
  const parseResult = parseJavaFileForExtraction(filePath);
  if (!parseResult) {
    return null;
  }

  const { cst, sourceCode } = parseResult;

  // テストメソッドを抽出
  const testMethods = extractMethodsFromAST(cst, sourceCode, testClass.className);

  testClass.methods = testMethods;

  return testClass;
}

/**
 * ASTからテストメソッドを抽出
 */
function extractMethodsFromAST(cst: any, sourceCode: string, className: string): TestMethod[] {
  const methods: TestMethod[] = [];

  try {
    const typeDeclarations = cst.children?.ordinaryCompilationUnit?.[0]?.children?.typeDeclaration;

    if (!typeDeclarations || typeDeclarations.length === 0) {
      return methods;
    }

    const typeDeclaration = typeDeclarations[0];
    const classDeclaration = typeDeclaration.children?.classDeclaration?.[0];
    const normalClassDeclaration = classDeclaration?.children?.normalClassDeclaration?.[0];
    const classBody = normalClassDeclaration?.children?.classBody?.[0];
    const classBodyDeclarations = classBody?.children?.classBodyDeclaration;

    if (!classBodyDeclarations) {
      return methods;
    }

    // 各メソッド宣言を処理
    for (const bodyDeclaration of classBodyDeclarations) {
      const classMemberDeclaration = bodyDeclaration.children?.classMemberDeclaration?.[0];
      if (!classMemberDeclaration) {
        continue;
      }

      const methodDeclaration = classMemberDeclaration.children?.methodDeclaration?.[0];
      if (!methodDeclaration) {
        continue;
      }

      // メソッド名を取得
      const methodHeader = methodDeclaration.children?.methodHeader?.[0];
      const methodDeclarator = methodHeader?.children?.methodDeclarator?.[0];
      const methodName = methodDeclarator?.children?.Identifier?.[0]?.image;

      if (!methodName) {
        continue;
      }

      // アノテーションを抽出
      const annotations = extractMethodAnnotations(methodDeclaration);

      // テスト関連のアノテーションがあるかチェック
      const hasTestAnnotation = annotations.some(ann =>
        ann.includes('@Test') ||
        ann.includes('@ParameterizedTest') ||
        ann.includes('@RepeatedTest') ||
        ann.includes('@BeforeEach') ||
        ann.includes('@AfterEach') ||
        ann.includes('@BeforeAll') ||
        ann.includes('@AfterAll')
      );

      if (!hasTestAnnotation) {
        continue;
      }

      // メソッドの開始・終了位置を取得
      const location = getMethodLocation(bodyDeclaration);

      if (!location) {
        continue;
      }

      // ソースコードを切り出し
      const methodSourceCode = extractSourceCode(sourceCode, location.startLine, location.endLine);

      // @DisplayNameと@Tagを抽出
      const displayName = extractAnnotationValue(annotations, 'DisplayName');
      const tags = extractAnnotationValues(annotations, 'Tag');

      const testMethod: TestMethod = {
        className,
        methodName,
        annotations,
        sourceCode: methodSourceCode,
        lineStart: location.startLine,
        lineEnd: location.endLine,
        displayName,
        tags: tags.length > 0 ? tags : undefined,
      };

      methods.push(testMethod);
    }
  } catch (error) {
    console.error('Failed to extract methods:', error);
  }

  return methods;
}

/**
 * メソッド宣言からアノテーションを抽出
 */
function extractMethodAnnotations(methodDeclaration: any): string[] {
  const annotations: string[] = [];

  try {
    const modifiers = methodDeclaration.children?.methodModifier;
    if (modifiers) {
      for (const modifier of modifiers) {
        const annotation = modifier.children?.annotation?.[0];
        if (annotation) {
          const annotationText = getAnnotationText(annotation);
          if (annotationText) {
            annotations.push(annotationText);
          }
        }
      }
    }
  } catch (error) {
    // エラーは無視
  }

  return annotations;
}

/**
 * アノテーションのテキスト表現を取得
 */
function getAnnotationText(annotation: any): string | null {
  try {
    // アノテーションは直接typeNameを持つ
    const typeName = annotation.children?.typeName?.[0];
    if (typeName) {
      const name = getTypeNameString(typeName);
      return `@${name}`;
    }
  } catch (error) {
    // エラーは無視
  }

  return null;
}

/**
 * タイプ名を文字列として取得
 */
function getTypeNameString(typeName: any): string {
  if (!typeName) return '';
  const identifiers = typeName.children?.Identifier;
  if (identifiers && identifiers.length > 0) {
    return identifiers.map((id: any) => id.image).join('.');
  }
  return '';
}

/**
 * 要素値を取得
 */
function getElementValue(elementValue: any): string | null {
  if (!elementValue) return null;

  try {
    // 文字列リテラル
    const stringLiteral = elementValue.children?.expression?.[0]?.children?.lambdaExpression?.[0]?.children?.ternaryExpression?.[0]?.children?.binaryExpression?.[0]?.children?.unaryExpression?.[0]?.children?.primary?.[0]?.children?.primaryPrefix?.[0]?.children?.literal?.[0]?.children?.StringLiteral?.[0];
    if (stringLiteral) {
      return stringLiteral.image;
    }
  } catch (error) {
    // エラーは無視
  }

  return null;
}

/**
 * メソッドの開始・終了行を取得
 */
function getMethodLocation(bodyDeclaration: any): { startLine: number; endLine: number } | null {
  try {
    // 最初のトークンと最後のトークンの位置を取得
    const tokens = getAllTokens(bodyDeclaration);
    if (tokens.length === 0) {
      return null;
    }

    const startLine = tokens[0].startLine || 1;
    const endLine = tokens[tokens.length - 1].endLine || startLine;

    return { startLine, endLine };
  } catch (error) {
    return null;
  }
}

/**
 * ノードからすべてのトークンを取得
 */
function getAllTokens(node: any): any[] {
  const tokens: any[] = [];

  function traverse(obj: any) {
    if (!obj) return;

    if (typeof obj === 'object') {
      // トークンの場合
      if (obj.image !== undefined && obj.startLine !== undefined) {
        tokens.push(obj);
      }

      // 配列の場合
      if (Array.isArray(obj)) {
        for (const item of obj) {
          traverse(item);
        }
      } else {
        // オブジェクトの場合
        for (const key in obj) {
          traverse(obj[key]);
        }
      }
    }
  }

  traverse(node);
  return tokens;
}

/**
 * ソースコードから指定行範囲を切り出し
 */
function extractSourceCode(sourceCode: string, startLine: number, endLine: number): string {
  const lines = sourceCode.split('\n');
  // 配列は0始まりなので-1
  const extractedLines = lines.slice(startLine - 1, endLine);
  return extractedLines.join('\n');
}

/**
 * アノテーションから特定の値を抽出
 */
function extractAnnotationValue(annotations: string[], annotationName: string): string | undefined {
  for (const ann of annotations) {
    if (ann.startsWith(`@${annotationName}(`)) {
      const match = ann.match(/@\w+\("(.+)"\)/);
      if (match && match[1]) {
        return match[1];
      }
    }
  }
  return undefined;
}

/**
 * アノテーションから複数の値を抽出
 */
function extractAnnotationValues(annotations: string[], annotationName: string): string[] {
  const values: string[] = [];
  for (const ann of annotations) {
    if (ann.startsWith(`@${annotationName}(`)) {
      const match = ann.match(/@\w+\("(.+)"\)/);
      if (match && match[1]) {
        values.push(match[1]);
      }
    }
  }
  return values;
}

import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const routeConfigPath = path.resolve(process.cwd(), 'src/routes.ts');
const source = fs.readFileSync(routeConfigPath, 'utf8');
const sourceFile = ts.createSourceFile(routeConfigPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const routeHelpers = new Set(['index', 'layout', 'route']);
const findings = [];

const isStringLiteral = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

const visit = (node) => {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && routeHelpers.has(node.expression.text)) {
    const moduleArgIndex = node.expression.text === 'route' ? 1 : 0;
    const moduleArg = node.arguments[moduleArgIndex];

    if (moduleArg && isStringLiteral(moduleArg) && moduleArg.text.endsWith('.js')) {
      const { line, character } = sourceFile.getLineAndCharacterOfPosition(moduleArg.getStart(sourceFile));
      findings.push({
        helper: node.expression.text,
        line: line + 1,
        column: character + 1,
        module: moduleArg.text,
      });
    }
  }

  ts.forEachChild(node, visit);
};

visit(sourceFile);

if (findings.length > 0) {
  console.error('Route modules must use TypeScript entry points. Found .js module references:');
  for (const finding of findings) {
    console.error(`- ${path.relative(process.cwd(), routeConfigPath)}:${finding.line}:${finding.column} ${finding.helper}(${finding.module})`);
  }
  process.exitCode = 1;
} else {
  console.log('Route modules use TypeScript entry points.');
}

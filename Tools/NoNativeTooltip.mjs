import ts from 'typescript';

const message = 'Use accessible labels/descriptions instead of native title tooltips.';
function propertyName(node) {
  if (node.type !== 'MemberExpression') return undefined;
  if (!node.computed && node.property.type === 'Identifier') return node.property.name;
  if (node.property.type === 'Literal' && typeof node.property.value === 'string')
    return node.property.value;
  return undefined;
}
function nativeElement(opening) {
  return (
    opening?.type === 'JSXOpeningElement' &&
    opening.name.type === 'JSXIdentifier' &&
    /^[a-z]/.test(opening.name.name) &&
    opening.name.name !== 'iframe'
  );
}

const noNativeTooltip = {
  meta: { type: 'problem', schema: [], messages: { tooltip: message } },
  create(context) {
    const services = context.sourceCode.parserServices;
    const checker = services.program?.getTypeChecker();
    function nativeTarget(node) {
      if (!checker || !services.esTreeNodeToTSNodeMap) return false;
      const source = services.esTreeNodeToTSNodeMap.get(node);
      const type = checker.getNonNullableType(checker.getTypeAtLocation(source));
      if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return false;
      function assignable(name) {
        const symbol = checker.resolveName(name, source, ts.SymbolFlags.Type, false);
        return Boolean(
          symbol && checker.isTypeAssignableTo(type, checker.getDeclaredTypeOfSymbol(symbol)),
        );
      }
      return assignable('Element') && !assignable('HTMLIFrameElement');
    }
    function report(node) {
      context.report({ node, messageId: 'tooltip' });
    }
    return {
      JSXAttribute(node) {
        if (
          nativeElement(node.parent) &&
          node.name.type === 'JSXIdentifier' &&
          node.name.name.toLowerCase() === 'title'
        )
          report(node);
      },
      JSXSpreadAttribute(node) {
        if (!nativeElement(node.parent) || !checker || !services.esTreeNodeToTSNodeMap) return;
        const source = services.esTreeNodeToTSNodeMap.get(node.argument);
        if (checker.getPropertyOfType(checker.getTypeAtLocation(source), 'title')) report(node);
      },
      AssignmentExpression(node) {
        if (propertyName(node.left)?.toLowerCase() === 'title' && nativeTarget(node.left.object))
          report(node);
      },
      CallExpression(node) {
        const name = propertyName(node.callee);
        const attribute =
          name === 'setAttribute'
            ? node.arguments[0]
            : name === 'setAttributeNS'
              ? node.arguments[1]
              : undefined;
        if (
          attribute?.type === 'Literal' &&
          typeof attribute.value === 'string' &&
          attribute.value.toLowerCase() === 'title' &&
          nativeTarget(node.callee.object)
        )
          report(node);
      },
    };
  },
};

// Only HTML start-tag attributes, not text, comments, scripts, or semantic <title> elements.
function htmlTooltips(source) {
  const matches = [];
  const tags =
    /<!--[^]*?-->|<(?:script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*>[^]*?<\/(?:script|style)\s*>|<([a-z][\w:-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  for (const tag of source.matchAll(tags)) {
    const name = tag[1];
    if (!name || name.toLowerCase() === 'iframe') continue;
    const rest = tag[0].slice(name.length + 1);
    const attrs = /\s+([^\s=/>]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g;
    for (const attr of rest.matchAll(attrs)) {
      if (attr[1].toLowerCase() !== 'title') continue;
      const index = tag.index + name.length + 1 + attr.index + attr[0].indexOf(attr[1]);
      const left = source.slice(0, index);
      matches.push({
        ruleId: 'portfolio/no-native-tooltip',
        severity: 2,
        message,
        line: left.split('\n').length,
        column: index - left.lastIndexOf('\n'),
      });
    }
  }
  return matches;
}

const html = (() => {
  const diagnostics = new Map();
  return {
    preprocess(source, filename) {
      diagnostics.set(filename, htmlTooltips(source));
      return [];
    },
    postprocess(_messages, filename) {
      const result = diagnostics.get(filename) ?? [];
      diagnostics.delete(filename);
      return result;
    },
  };
})();
export default { rules: { 'no-native-tooltip': noNativeTooltip }, processors: { html } };

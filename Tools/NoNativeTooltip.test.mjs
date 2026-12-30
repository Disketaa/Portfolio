import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

test('native tooltips are forbidden without blocking content, iframe accessibility or document titles', async () => {
  const eslint = new ESLint();
  const source = `const anchor=document.createElement('a');
anchor.title='x'; anchor.setAttribute('title','x'); anchor['title']='x'; anchor.setAttributeNS(null,'title','x');
const data={title:'Allowed'}; document.title=data.title;
const frame=document.createElement('iframe');frame.title='Accessible';
const props={title:'x'};
const Custom=({title}:{title:string})=><span>{title}</span>;
export const Demo=()=> <><button title="x"/><span {...props}/><iframe src="about:blank" title="Accessible"/><svg><title>Accessible</title></svg><Custom title="Allowed"/></>;`;
  const [result] = await eslint.lintText(source, { filePath: 'Source/Components/CasePlayer.tsx' });
  const findings = result.messages.filter((x) => x.ruleId === 'portfolio/no-native-tooltip');
  assert.deepEqual(
    findings.map((x) => x.line),
    [2, 2, 2, 2, 7, 7],
  );
  const [html] = await eslint.lintText(
    '<html><head><title>Semantic</title></head><body><!--<p title="x">--><div data-label="title=no" TITLE="bad">text</div><iframe title="Accessible"></iframe><svg><title>Allowed</title></svg><script>const sample="<a title=x>";</script></body></html>',
    { filePath: 'Index.html' },
  );
  assert.equal(html.messages.filter((x) => x.ruleId === 'portfolio/no-native-tooltip').length, 1);
});

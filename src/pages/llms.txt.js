import { publishedIssues, sitePath } from '../issue-paths.js';

export function GET() {
  const links = publishedIssues.map(issue => `- [${issue.title}](${sitePath(`${issue.slug}/`)})：${issue.subtitle}`);
  return new Response([
    '# Style',
    '',
    '> 生活与科研微杂志。按顺序阅读图文和短片。',
    '',
    '## 阅读索引',
    '',
    `- [期刊目录](${sitePath('agent/')})`,
    `- [JSON 目录](${sitePath('agent/site.json')})`,
    ...links,
    '',
  ].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

import { publishedIssues, sitePath } from '../../issue-paths.js';

export function GET() {
  return Response.json({
    title: 'Style',
    language: 'zh-CN',
    reader: sitePath('agent/'),
    issues: publishedIssues.map(issue => ({
      title: issue.title,
      description: issue.subtitle,
      url: sitePath(`${issue.slug}/`),
      pages: issue.pages.map((page, index) => ({
        position: index + 1,
        title: page.title,
        section: page.label,
        hasVideo: Boolean(page.video),
      })),
    })),
  });
}

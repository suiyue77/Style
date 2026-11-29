const issues = Object.values(import.meta.glob('./content/*.json', { eager: true, import: 'default' }));

export const publishedIssues = issues.filter(issue => issue.slug !== 'local-reference');

export function sitePath(path = '') {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
}

export function paths() {
  const visible = import.meta.env.DEV ? issues : publishedIssues;
  return visible.map(issue => ({ params: { issue: issue.slug }, props: { issue } }));
}

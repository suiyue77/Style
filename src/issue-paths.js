const issues = import.meta.glob('./content/*.json', { eager: true, import: 'default' });
export function paths() {
  return Object.values(issues).filter(issue => import.meta.env.DEV || issue.slug !== "local-reference").map(issue => ({ params: { issue: issue.slug }, props: { issue } }));
}

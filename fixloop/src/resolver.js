import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';

const resolver = new Resolver();

resolver.define('getIssueContext', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (!issueKey) return { mode: 'demo', issue: null, related: [] };

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,issuetype,project,labels`,
    { headers: { Accept: 'application/json' } }
  );
  if (!response.ok) throw new Error(`Jira returned ${response.status}`);
  const data = await response.json();
  const summary = data.fields?.summary || 'Untitled issue';
  const jql = `project = "${data.fields?.project?.key}" AND issuetype = Bug AND statusCategory != Done ORDER BY updated DESC`;
  const search = await api.asUser().requestJira(
    route`/rest/api/3/search?jql=${jql}&fields=summary,status,issuetype&maxResults=12`,
    { headers: { Accept: 'application/json' } }
  );
  const results = search.ok ? await search.json() : { issues: [] };
  return {
    mode: 'jira',
    issue: { key: issueKey, summary, status: data.fields?.status?.name || 'Unknown', project: data.fields?.project?.key },
    related: (results.issues || []).filter((item) => item.key !== issueKey).map((item) => ({
      key: item.key,
      summary: item.fields?.summary || 'Untitled issue',
      status: item.fields?.status?.name || 'Unknown'
    }))
  };
});

export const handler = resolver.getDefinitions();

/** Helpers to query issues and their features in a consistent order. */
import { getCollection } from 'astro:content';

export async function getCurrentIssue() {
  const current = await getCollection('issues', ({ data }) => data.status === 'current');
  return current[0];
}

/** Published issues (drafts are only built in branch previews, see DEPLOY.md). */
export async function getVisibleIssues() {
  const showDrafts = Boolean(import.meta.env.PUBLIC_PREVIEW_BRANCH) || import.meta.env.DEV;
  return getCollection('issues', ({ data }) => showDrafts || data.status !== 'draft');
}

export async function getFeatures(issueId: string) {
  const features = await getCollection('features', ({ data }) => data.issue === issueId);
  return features.sort((a, b) => a.data.order - b.data.order);
}

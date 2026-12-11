import { copyFile, mkdir, readFile } from 'node:fs/promises';

const categories = new Set(['website','commerce','branding','software','seo']);
const imageFile = /^[a-z0-9][a-z0-9._-]*\.(webp|avif|png|jpe?g)$/i;
export const localized = (value, language) => typeof value === 'string' ? value : value[language] ?? value.en;

export async function loadProjects() {
  const entries = JSON.parse(await readFile('config/projects.json','utf8'));
  if (!Array.isArray(entries)) throw new Error('config/projects.json must contain an array');
  const projects = entries.filter(project => project.published !== false);
  const seen = new Set();
  for (const item of projects) {
    const validText = value => typeof value === 'string' ? value.trim() : Boolean(value?.en && Object.values(value).every(text => typeof text === 'string' && text.trim()));
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || seen.has(item.id) ||
        !validText(item.title) || !validText(item.description) || !categories.has(item.category) ||
        (item.cover && (!imageFile.test(item.cover) || !validText(item.coverAlt))) ||
        (item.stack && (!Array.isArray(item.stack) || !item.stack.every(tag => typeof tag === 'string'))) ||
        (item.year && (!Number.isInteger(item.year) || item.year < 1900 || item.year > 2200)) ||
        (item.url && !/^https:\/\/[^\s]+$|^\/(?!\/)[a-z0-9-]+\/$/i.test(item.url))) {
      throw new Error('Invalid portfolio entry: ' + item.id);
    }
    seen.add(item.id);
  }
  await mkdir('dist/projects',{recursive:true});
  await Promise.all(projects.filter(project=>project.cover).map(project =>
    copyFile('src/projects/'+project.cover,'dist/projects/'+project.cover)));
  return projects;
}

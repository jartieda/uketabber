const STORAGE_KEY = 'uketabber_projects';

function getProjects() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function listProjects() {
  return getProjects().map(({ id, title, bpm, updatedAt, measures }) => ({
    id,
    title,
    bpm,
    updatedAt,
    measuresCount: Array.isArray(measures) ? measures.length : 0,
  }));
}

export function saveProject(song) {
  const projects = getProjects().filter((p) => p.id !== song.id);
  const updated = { ...song, updatedAt: new Date().toISOString() };
  projects.unshift(updated); // newest first
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return updated;
}

export function loadProject(id) {
  return getProjects().find((p) => p.id === id) ?? null;
}

export function deleteProject(id) {
  const projects = getProjects().filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function renameProject(id, newTitle) {
  const title = String(newTitle || '').trim();
  if (!title) return null;
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === id);
  if (index === -1) return null;
  const updated = {
    ...projects[index],
    title,
    updatedAt: new Date().toISOString(),
  };
  projects[index] = updated;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return updated;
}

export function duplicateProject(id) {
  const projects = getProjects();
  const original = projects.find((p) => p.id === id);
  if (!original) return null;

  const clone = {
    ...original,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    title: `${original.title || 'Sin titulo'} (copia)`,
    updatedAt: new Date().toISOString(),
  };

  projects.unshift(clone);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return clone;
}

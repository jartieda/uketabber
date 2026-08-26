const STORAGE_KEY = 'uketabber_projects';

function getProjects() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function listProjects() {
  return getProjects().map(({ id, title, bpm, updatedAt }) => ({ id, title, bpm, updatedAt }));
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

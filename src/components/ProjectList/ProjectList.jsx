import React, { useEffect, useState } from 'react';
import { listProjects, deleteProject, loadProject } from '../../hooks/useLocalStorage';
import { useSong } from '../../context/SongContext';

export default function ProjectList({ onOpen, onNew }) {
  const { dispatch } = useSong();
  const [projects, setProjects] = useState([]);

  function refresh() {
    setProjects(listProjects());
  }

  useEffect(() => {
    refresh();
  }, []);

  function handleOpen(id) {
    const song = loadProject(id);
    if (song) {
      dispatch({ type: 'LOAD_SONG', payload: song });
      onOpen();
    }
  }

  function handleDelete(e, id) {
    e.stopPropagation();
    if (window.confirm('¿Eliminar este proyecto?')) {
      deleteProject(id);
      refresh();
    }
  }

  function handleNew() {
    dispatch({ type: 'NEW_SONG' });
    onNew();
  }

  return (
    <div className="project-list">
      <div className="project-list-header">
        <h1 className="app-title">🎵 UkeTAbber</h1>
        <p className="app-subtitle">Editor de tablaturas para ukelele</p>
        <button className="btn btn-primary btn-large" onClick={handleNew}>
          + Nueva canción
        </button>
      </div>

      <div className="project-list-body">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>No hay proyectos guardados todavía.</p>
            <p>¡Crea tu primera canción!</p>
          </div>
        ) : (
          <div className="project-cards">
            {projects.map((p) => (
              <div key={p.id} className="project-card" onClick={() => handleOpen(p.id)}>
                <div className="project-card-title">{p.title || 'Sin título'}</div>
                <div className="project-card-meta">{p.bpm} BPM · {new Date(p.updatedAt).toLocaleDateString('es-ES')}</div>
                <button
                  className="project-card-delete"
                  onClick={(e) => handleDelete(e, p.id)}
                  title="Eliminar"
                >
                  🗑
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

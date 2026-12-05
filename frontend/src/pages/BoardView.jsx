import { useState } from 'react';
import toast from 'react-hot-toast';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import api, { errMsg } from '../api/client';
import useApplications from '../hooks/useApplications';
import ApplicationModal from '../components/ApplicationModal';
import NotesModal from '../components/NotesModal';
import { STATUSES } from '../utils/constants';

export default function BoardView() {
  const { apps, setApps, loading, reload } = useApplications();
  const [showForm, setShowForm] = useState(false);
  const [notesFor, setNotesFor] = useState(null);

  const onDragEnd = async ({ draggableId, destination, source }) => {
    if (!destination || destination.droppableId === source.droppableId) return;
    const status = destination.droppableId;
    const prev = apps;
    setApps(apps.map((a) => (a.id === draggableId ? { ...a, current_status: status } : a)));
    try {
      await api.put(`/applications/${draggableId}/status`, { status });
    } catch (err) {
      setApps(prev);
      toast.error(errMsg(err, 'Could not move application'));
    }
  };

  if (loading) return <p className="muted center">Loading board...</p>;

  return (
    <>
      <div className="page-head">
        <h1>Application Board</h1>
        <button className="btn" onClick={() => setShowForm(true)}>+ Add Application</button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="board">
          {STATUSES.map((col) => {
            const items = apps.filter((a) => a.current_status === col.key);
            return (
              <div key={col.key} className="column" style={{ borderTopColor: col.color }}>
                <div className="column-head">
                  <strong>{col.label}</strong>
                  <span className="count">{items.length}</span>
                </div>
                <Droppable droppableId={col.key}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.droppableProps} className={`dropzone ${snapshot.isDraggingOver ? 'over' : ''}`}>
                      {items.length === 0 && !snapshot.isDraggingOver && <p className="muted center small">Drop applications here</p>}
                      {items.map((a, i) => (
                        <Draggable key={a.id} draggableId={a.id} index={i}>
                          {(p, snap) => (
                            <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps} className={`kcard ${snap.isDragging ? 'dragging' : ''}`}>
                              <strong>{a.role_title}</strong>
                              <span className="muted small">{a.company_name}</span>
                              <button className="link-btn small" onClick={() => setNotesFor(a)}>Notes ({a.notes_count})</button>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {showForm && (
        <ApplicationModal
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            reload();
          }}
        />
      )}
      {notesFor && (
        <NotesModal
          application={notesFor}
          onClose={() => setNotesFor(null)}
          onCountChange={(id, n) => setApps((list) => list.map((a) => (a.id === id ? { ...a, notes_count: n } : a)))}
        />
      )}
    </>
  );
}

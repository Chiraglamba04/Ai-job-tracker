import React from 'react';
import { useDroppable, useDraggable, DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { useApplications, KANBAN_COLUMNS } from '../context/ApplicationContext';
import { Briefcase, Calendar, DollarSign, Edit3, Trash2, ArrowUpRight, Sparkles } from 'lucide-react';

// STYLED DRAGGABLE CARD COMPONENT
function KanbanCard({ application, onEdit, onDelete, onScan }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: application.id.toString(),
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        opacity: isDragging ? 0.5 : 1,
        cursor: 'grabbing',
        zIndex: 50,
      }
    : { cursor: 'grab' };

  // Calculate score styling
  const getScoreBadgeClass = (score) => {
    if (!score) return 'bg-white/5 text-gray-400 border-white/5';
    if (score >= 85) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]';
    if (score >= 70) return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
    return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      class="group relative glass-panel hover:glass-panel-glow rounded-xl p-4 border border-white/5 hover:border-indigo-500/20 transition-all duration-300 animate-fade-in-up shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex flex-col justify-between h-[160px] cursor-grab select-none active:cursor-grabbing"
    >
      {/* Glow highlight */}
      <div class="absolute inset-0 bg-gradient-to-br from-indigo-500/0 via-indigo-500/0 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl pointer-events-none"></div>

      <div>
        {/* Row 1: Company + AI Match Score */}
        <div class="flex items-start justify-between">
          <span class="text-xs font-semibold uppercase tracking-wider text-indigo-400/90 font-display">
            {application.company}
          </span>

          {application.resume_match_score ? (
            <span class={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${getScoreBadgeClass(application.resume_match_score)}`}>
              {application.resume_match_score}% Match
            </span>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onScan(application);
              }}
              {...listeners} // Wait, listeners shouldn't intercept button clicks. Actually, we stop propagation, which is good.
              // But let's be careful. The handle must be overall, or we can make the card click triggers different.
              class="text-[9px] px-2 py-0.5 rounded-full font-semibold border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 hover:bg-indigo-500/20 transition-colors flex items-center space-x-1 cursor-pointer"
            >
              <Sparkles size={8} />
              <span>Scan AI</span>
            </button>
          )}
        </div>

        {/* Row 2: Role Title */}
        <h4 class="font-display font-semibold text-gray-100 text-sm mt-1 group-hover:text-white transition-colors truncate">
          {application.role}
        </h4>

        {/* Row 3: Metadata (Salary, date) */}
        <div class="flex flex-col mt-2.5 space-y-1">
          {application.salary_range && (
            <div class="flex items-center text-[11px] text-gray-400">
              <DollarSign size={12} class="mr-1 text-emerald-400/80" />
              <span>{application.salary_range}</span>
            </div>
          )}
          <div class="flex items-center text-[11px] text-gray-500">
            <Calendar size={12} class="mr-1" />
            <span>Applied: {new Date(application.date_applied).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
          </div>
        </div>
      </div>

      {/* Row 4: Card Controls (Fade in on hover) */}
      <div class="flex items-center justify-between mt-3 pt-2.5 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onScan(application);
          }}
          class="text-[10px] flex items-center space-x-1 text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer"
        >
          <Sparkles size={11} />
          <span>Resume Feedback</span>
        </button>

        <div class="flex items-center space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(application);
            }}
            class="p-1 rounded bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Edit Application"
          >
            <Edit3 size={11} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(application.id);
            }}
            class="p-1 rounded bg-red-500/5 text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
            title="Delete Application"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}

// DROPPABLE COLUMN COMPONENT
function KanbanColumn({ status, applications, onEdit, onDelete, onScan }) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  // Unique header styles for each stage
  const getHeaderColors = (status) => {
    switch (status) {
      case 'Wishlist': return { border: 'border-l-cyan-400', text: 'text-cyan-400', bg: 'bg-cyan-500/5' };
      case 'Applied': return { border: 'border-l-purple-400', text: 'text-purple-400', bg: 'bg-purple-500/5' };
      case 'Interview': return { border: 'border-l-indigo-400', text: 'text-indigo-400', bg: 'bg-indigo-500/5' };
      case 'Offer': return { border: 'border-l-emerald-400', text: 'text-emerald-400', bg: 'bg-emerald-500/5' };
      case 'Rejected': return { border: 'border-l-rose-400', text: 'text-rose-400', bg: 'bg-rose-500/5' };
      default: return { border: 'border-l-gray-400', text: 'text-gray-400', bg: 'bg-white/5' };
    }
  };

  const headerStyle = getHeaderColors(status);

  return (
    <div
      ref={setNodeRef}
      class={`flex flex-col w-full min-w-[250px] sm:min-w-[270px] lg:min-w-[240px] xl:min-w-[220px] max-h-[calc(100vh-220px)] rounded-xl border border-white/5 transition-colors p-3 ${
        isOver ? 'bg-indigo-500/5 border-indigo-500/20' : 'bg-slate-900/40'
      }`}
    >
      {/* Column Title Block */}
      <div class={`flex items-center justify-between border-l-4 ${headerStyle.border} pl-2 py-1 mb-4`}>
        <div class="flex items-center space-x-2">
          <span class="font-display font-bold text-sm tracking-tight text-white">{status}</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-400 font-bold border border-white/5">
            {applications.length}
          </span>
        </div>
      </div>

      {/* Cards List Scroller */}
      <div class="flex-grow flex flex-col space-y-3 overflow-y-auto kanban-scrollbar pr-0.5 pb-8 min-h-[200px]">
        {applications.length === 0 ? (
          <div class="flex-grow flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-xl p-6 text-center text-gray-500 min-h-[150px]">
            <Briefcase size={20} class="mb-2 text-gray-600" />
            <p class="text-[10px] uppercase font-bold tracking-wider">Empty Stage</p>
            <p class="text-[9px] text-gray-600 mt-0.5">Drag applications here</p>
          </div>
        ) : (
          applications.map((app) => (
            <KanbanCard
              key={app.id}
              application={app}
              onEdit={onEdit}
              onDelete={onDelete}
              onScan={onScan}
            />
          ))
        )}
      </div>
    </div>
  );
}

// MAIN KANBAN BOARD CONTAINER
export default function KanbanBoard({ onEditApp, onDeleteApp, onScanApp }) {
  const { applications, moveApplicationOptimistic } = useApplications();

  // Sensors for rich pointer dragging interaction
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require drag movement threshold to prevent intercepting single clicks
      },
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id; // Could be column ID (status) or card ID.
    
    // 1. Identify destination status column
    let targetStatus = null;
    let newIndex = 0;

    if (KANBAN_COLUMNS.includes(overId)) {
      // Dropped directly on an empty column background
      targetStatus = overId;
      const colApps = applications.filter(a => a.status === targetStatus);
      newIndex = colApps.length;
    } else {
      // Dropped on another card inside a column. Look up destination details.
      const targetCard = applications.find(a => a.id.toString() === overId);
      if (targetCard) {
        targetStatus = targetCard.status;
        const colApps = applications
          .filter(a => a.status === targetStatus)
          .sort((a, b) => a.column_order - b.column_order);
        newIndex = colApps.findIndex(a => a.id === targetCard.id);
      }
    }

    if (!targetStatus) return;

    // Trigger context handler to update state optimistically and notify server
    moveApplicationOptimistic(activeId, targetStatus, newIndex);
  };

  // Group applications by status column
  const getColApps = (status) => {
    return applications
      .filter((app) => app.status === status)
      .sort((a, b) => a.column_order - b.column_order);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div class="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4 w-full overflow-x-auto pb-4 kanban-scrollbar select-none">
        {KANBAN_COLUMNS.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            applications={getColApps(status)}
            onEdit={onEditApp}
            onDelete={onDeleteApp}
            onScan={onScanApp}
          />
        ))}
      </div>
    </DndContext>
  );
}

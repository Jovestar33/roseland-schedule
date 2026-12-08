'use client';
import { Draggable, Droppable } from '@hello-pangea/dnd';
import { GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';

export function LibraryGroup({id, type, children}: {id: string; type: string; children: ReactNode}) {
  return <Droppable droppableId={id} type={type}>{drop =>
    <div ref={drop.innerRef} {...drop.droppableProps}>{children}{drop.placeholder}</div>
  }</Droppable>;
}

export function LibraryItem({id, index, enabled, name, children}: {
  id: string; index: number; enabled: boolean; name: string; children: (handle: ReactNode) => ReactNode;
}) {
  return <Draggable draggableId={id} index={index} isDragDisabled={!enabled}>{drag =>
    <div ref={drag.innerRef} {...drag.draggableProps}>{children(enabled &&
      <span {...drag.dragHandleProps} className="lbt-drag-handle" aria-label={'Arrange '+name}
        title="Drag to reorder, or use Space and the arrow keys"
        onClick={event=>{event.preventDefault();event.stopPropagation();}}><GripVertical size={16}/></span>
    )}</div>
  }</Draggable>;
}

"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function SortableHeading({ id, index, value, onChange, onRemove, disabled }: { id: string; index: number; value: string; onChange: (value: string) => void; onRemove: () => void; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 rounded-lg border bg-white p-2 ${isDragging ? "border-zinc-400 shadow-lg" : "border-zinc-200"}`}>
    <button type="button" className="cursor-grab rounded p-1 text-zinc-300 hover:text-zinc-600 disabled:cursor-not-allowed" {...attributes} {...listeners} disabled={disabled} aria-label="Drag heading"><GripVertical className="h-4 w-4" /></button>
    <span className="w-5 text-xs font-medium text-zinc-400">H2</span>
    <Input value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className="border-0 shadow-none focus-visible:ring-0" aria-label={`H2 heading ${index + 1}`} />
    <Button type="button" variant="ghost" size="icon" onClick={onRemove} disabled={disabled || false} aria-label="Delete heading"><Trash2 className="text-zinc-400" /></Button>
  </div>;
}

export function OutlineEditor({ headings, onChange, onApprove, onRegenerate, onAdd, loading, approved }: { headings: string[]; onChange: (headings: string[]) => void; onApprove: () => void; onRegenerate: () => void; onAdd: () => void; loading: boolean; approved: boolean }) {
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function dragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = headings.indexOf(String(active.id));
    const newIndex = headings.indexOf(String(over.id));
    if (oldIndex >= 0 && newIndex >= 0) onChange(arrayMove(headings, oldIndex, newIndex));
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Article outline</h2><p className="mt-1 text-sm text-zinc-500">Edit, reorder, or add headings before approval.</p></div><Badge variant={approved ? "success" : "warning"}>{approved ? "Approved" : "Awaiting approval"}</Badge></div>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
      <SortableContext items={headings} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">{headings.map((heading, index) => <SortableHeading key={heading} id={heading} index={index} value={heading} disabled={approved || loading} onChange={(value) => onChange(headings.map((item, itemIndex) => itemIndex === index ? value : item))} onRemove={() => onChange(headings.filter((_, itemIndex) => itemIndex !== index))} />)}</div>
      </SortableContext>
    </DndContext>
    <Button type="button" variant="outline" size="sm" onClick={onAdd} disabled={approved || loading}><Plus /> Add H2 heading</Button>
    <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4"><Button onClick={onApprove} disabled={approved || loading || headings.length < 7 || headings.length > 8}><Check /> {approved ? "Outline approved" : "Approve outline"}</Button><Button variant="outline" onClick={onRegenerate} disabled={loading}><RefreshCw /> Regenerate</Button></div>
    {!approved && (headings.length < 7 || headings.length > 8) && <p className="text-xs text-amber-600">Keep 7 or 8 headings to approve the outline.</p>}
  </div>;
}

import { useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { useEvents } from '../hooks/useEvents.js';
import { EventModal } from '../components/calendar/EventModal.jsx';
import { FAB } from '../components/ui/Button.jsx';

export default function CalendarPage() {
  const calRef = useRef(null);
  const [range, setRange] = useState({ start: null, end: null });
  const { events, createEvent, updateEvent, deleteEvent } = useEvents(range.start, range.end);
  const [modal, setModal] = useState({ open: false, event: null });

  const fcEvents = events.map(ev => ({
    id: String(ev.id),
    title: ev.title,
    start: ev.start_time,
    end: ev.end_time || undefined,
    allDay: !!ev.all_day,
    backgroundColor: ev.user_color || '#6366f1',
    extendedProps: { raw: ev },
  }));

  function openCreate(info) {
    setModal({ open: true, event: { start: info.date || info.start } });
  }

  function openEdit(info) {
    setModal({ open: true, event: info.event.extendedProps.raw });
  }

  async function handleDrop(info) {
    await updateEvent(info.event.extendedProps.raw.id, {
      start_time: info.event.start.toISOString(),
      end_time: info.event.end ? info.event.end.toISOString() : null,
    });
  }

  return (
    <div className="p-4 md:p-6 h-full flex flex-col max-w-5xl mx-auto w-full">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex-1">
        <FullCalendar
          ref={calRef}
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView={window.innerWidth < 640 ? 'listWeek' : 'dayGridMonth'}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,listWeek',
          }}
          events={fcEvents}
          editable
          selectable
          select={openCreate}
          eventClick={openEdit}
          eventDrop={handleDrop}
          eventResize={handleDrop}
          datesSet={info => setRange({ start: info.startStr, end: info.endStr })}
          height="100%"
          eventTimeFormat={{ hour: 'numeric', minute: '2-digit', meridiem: 'short' }}
        />
      </div>

      <FAB label="Add event" onClick={() => setModal({ open: true, event: {} })}>
        <span className="text-2xl leading-none">+</span>
      </FAB>

      <EventModal
        open={modal.open}
        event={modal.event}
        onClose={() => setModal({ open: false, event: null })}
        onCreate={createEvent}
        onUpdate={updateEvent}
        onDelete={deleteEvent}
      />
    </div>
  );
}

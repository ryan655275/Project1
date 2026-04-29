import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';

export function useEvents(start, end) {
  const params = start && end ? `?start=${start}&end=${end}` : '';
  const { data, error, mutate } = useSWR(`/events${params}`, fetcher);
  return {
    events: data || [],
    loading: !data && !error,
    error,
    mutate,
    async createEvent(body) { await api.post('/events', body); mutate(); },
    async updateEvent(id, body) { await api.patch(`/events/${id}`, body); mutate(); },
    async deleteEvent(id) { await api.delete(`/events/${id}`); mutate(); },
  };
}

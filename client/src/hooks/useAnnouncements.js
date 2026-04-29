import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';

export function useAnnouncements() {
  const { data, error, mutate } = useSWR('/announcements', fetcher);
  return {
    announcements: data || [],
    loading: !data && !error,
    error,
    mutate,
    async create(body) { await api.post('/announcements', body); mutate(); },
    async update(id, body) { await api.patch(`/announcements/${id}`, body); mutate(); },
    async remove(id) { await api.delete(`/announcements/${id}`); mutate(); },
    async uploadPhoto(id, file) {
      const form = new FormData();
      form.append('photo', file);
      const result = await api.upload(`/announcements/${id}/photo`, form);
      mutate();
      return result;
    },
  };
}

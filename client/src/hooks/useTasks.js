import useSWR from 'swr';
import { fetcher, api } from '../api/client.js';

export function useTaskLists() {
  const { data, error, mutate } = useSWR('/tasks/lists', fetcher);
  return {
    lists: data || [],
    loading: !data && !error,
    mutate,
    async createList(name) { await api.post('/tasks/lists', { name }); mutate(); },
    async updateList(id, name) { await api.patch(`/tasks/lists/${id}`, { name }); mutate(); },
    async deleteList(id) { await api.delete(`/tasks/lists/${id}`); mutate(); },
  };
}

export function useTasks(listId) {
  const params = listId ? `?list_id=${listId}` : '';
  const { data, error, mutate } = useSWR(`/tasks${params}`, fetcher);
  return {
    tasks: data || [],
    loading: !data && !error,
    error,
    mutate,
    async createTask(body) { await api.post('/tasks', body); mutate(); },
    async updateTask(id, body) { await api.patch(`/tasks/${id}`, body); mutate(); },
    async deleteTask(id) { await api.delete(`/tasks/${id}`); mutate(); },
    async uploadPhoto(id, file) {
      const form = new FormData();
      form.append('photo', file);
      const result = await api.upload(`/tasks/${id}/photo`, form);
      mutate();
      return result;
    },
  };
}

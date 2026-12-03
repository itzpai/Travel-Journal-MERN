import api from "../lib/axios";
import { TravelEntry, TravelEntryFormData, ApiResponse } from "../types";

export const uploadImage = async (
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> => {
  const form = new FormData();
  form.append("image", file);
  const response = await api.post<ApiResponse<{ url: string }>>("/uploads", form, {
    onUploadProgress: (e) =>
      onProgress?.(Math.round((e.loaded / (e.total ?? 1)) * 100)),
  });
  if (!response.data.data) {
    throw new Error(response.data.message || "Failed to upload image");
  }
  return response.data.data.url;
};

export const getAllEntries = async (): Promise<TravelEntry[]> => {
  const response = await api.get<ApiResponse<TravelEntry[]>>("/entries");
  return response.data.data || [];
};

export const getEntryById = async (id: string): Promise<TravelEntry> => {
  const response = await api.get<ApiResponse<TravelEntry>>(`/entries/${id}`);
  if (!response.data.data) {
    throw new Error(response.data.message || "Entry not found");
  }
  return response.data.data;
};

export const createEntry = async (
  formData: TravelEntryFormData
): Promise<TravelEntry> => {
  const response = await api.post<ApiResponse<TravelEntry>>(
    "/entries",
    formData
  );
  if (!response.data.data) {
    throw new Error(response.data.message || "Failed to create entry");
  }
  return response.data.data;
};

export const updateEntry = async (
  id: string,
  formData: Partial<TravelEntryFormData>
): Promise<TravelEntry> => {
  const response = await api.put<ApiResponse<TravelEntry>>(
    `/entries/${id}`,
    formData
  );
  if (!response.data.data) {
    throw new Error(response.data.message || "Failed to update entry");
  }
  return response.data.data;
};

export const deleteEntry = async (id: string): Promise<void> => {
  const response = await api.delete<ApiResponse<{}>>(`/entries/${id}`);
  if (response.data.code !== "200") {
    throw new Error(response.data.message || "Failed to delete entry");
  }
};

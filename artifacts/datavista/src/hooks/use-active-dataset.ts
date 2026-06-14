import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ActiveDatasetState {
  activeDatasetId: string | null;
  setActiveDatasetId: (id: string | null) => void;
}

export const useActiveDataset = create<ActiveDatasetState>()(
  persist(
    (set) => ({
      activeDatasetId: null,
      setActiveDatasetId: (id) => set({ activeDatasetId: id }),
    }),
    {
      name: "datavista-active-dataset",
    }
  )
);

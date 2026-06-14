import { useQueryClient } from "@tanstack/react-query";
import { useActiveDataset } from "@/hooks/use-active-dataset";
import {
  useListDatasets,
  useDeleteDataset,
  getListDatasetsQueryKey,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Upload, Trash2, CheckCircle, FileSpreadsheet, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

export default function Settings() {
  const queryClient = useQueryClient();
  const { activeDatasetId, setActiveDatasetId } = useActiveDataset();
  const { data: datasets, isLoading } = useListDatasets();
  const deleteMutation = useDeleteDataset();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({ queryKey: getListDatasetsQueryKey() });
      if (activeDatasetId === id) {
        const remaining = datasets?.filter((d) => d.id !== id) ?? [];
        setActiveDatasetId(remaining.length > 0 ? remaining[0].id : null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const sortedDatasets = datasets
    ? [...datasets].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    : [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your datasets and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dataset Management</CardTitle>
          <CardDescription>
            {datasets ? `${datasets.length} dataset${datasets.length !== 1 ? "s" : ""} uploaded` : "Loading..."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : sortedDatasets.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No datasets uploaded yet.</p>
              <Link href="/upload"><Button>Upload CSV</Button></Link>
            </div>
          ) : (
            <div className="divide-y">
              {sortedDatasets.map((ds) => {
                const isActive = ds.id === activeDatasetId;
                const isDeleting = deletingId === ds.id;

                return (
                  <div key={ds.id} className={`py-4 flex items-center gap-4 transition-opacity ${isDeleting ? "opacity-40" : ""}`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isActive ? "bg-primary/10" : "bg-muted"}`}>
                      <FileSpreadsheet className={`w-5 h-5 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{ds.filename}</p>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                            <CheckCircle className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(ds.uploadedAt).toLocaleString()} · {ds.totalRows.toLocaleString()} rows · {ds.totalColumns} columns
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!isActive && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveDatasetId(ds.id)}
                          disabled={isDeleting}
                        >
                          Set Active
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(ds.id)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <span className="text-xs">Deleting...</span>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About DataVista</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            {[
              { label: "Frontend", value: "React + Vite" },
              { label: "Charts", value: "Recharts" },
              { label: "Backend", value: "Express 5 + Node.js" },
              { label: "Database", value: "PostgreSQL + Drizzle" },
              { label: "Data Processing", value: "csv-parse (Node.js)" },
              { label: "Styling", value: "Tailwind CSS v4" },
            ].map(({ label, value }) => (
              <div key={label} className="bg-muted/40 rounded-lg p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-medium mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

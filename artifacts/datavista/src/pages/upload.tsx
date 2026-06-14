import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { Upload as UploadIcon, FileSpreadsheet, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useActiveDataset } from "@/hooks/use-active-dataset";
import { getListDatasetsQueryKey } from "@workspace/api-client-react";
import { useListDatasets } from "@workspace/api-client-react";

type UploadStatus = "idle" | "uploading" | "success" | "error";

interface UploadResult {
  filename: string;
  status: UploadStatus;
  message?: string;
  id?: string;
}

export default function Upload() {
  const queryClient = useQueryClient();
  const { setActiveDatasetId } = useActiveDataset();
  const { data: datasets } = useListDatasets();
  const [results, setResults] = useState<UploadResult[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/datasets/upload", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Upload failed" }));
      throw new Error(err.error || "Upload failed");
    }

    return res.json();
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    setIsUploading(true);

    const newResults: UploadResult[] = acceptedFiles.map((f) => ({
      filename: f.name,
      status: "uploading",
    }));
    setResults((prev) => [...newResults, ...prev]);

    for (let i = 0; i < acceptedFiles.length; i++) {
      const file = acceptedFiles[i];
      try {
        const data = await uploadFile(file);
        setResults((prev) =>
          prev.map((r, idx) =>
            idx === i ? { ...r, status: "success", id: data.id, message: `${data.totalRows} rows, ${data.totalColumns} columns` } : r
          )
        );
        setActiveDatasetId(data.id);
        await queryClient.invalidateQueries({ queryKey: getListDatasetsQueryKey() });
      } catch (err) {
        setResults((prev) =>
          prev.map((r, idx) =>
            idx === i ? { ...r, status: "error", message: err instanceof Error ? err.message : "Upload failed" } : r
          )
        );
      }
    }

    setIsUploading(false);
  }, [uploadFile, queryClient, setActiveDatasetId]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: true,
    disabled: isUploading,
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Upload</h1>
        <p className="text-muted-foreground mt-1">Upload CSV files to analyze your data instantly</p>
      </div>

      <Card>
        <CardContent className="p-8">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200 ${
              isDragActive
                ? "border-primary bg-primary/5 scale-[1.01]"
                : "border-border hover:border-primary/50 hover:bg-muted/30"
            } ${isUploading ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors ${isDragActive ? "bg-primary/20" : "bg-muted"}`}>
                {isUploading ? (
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                ) : (
                  <UploadIcon className={`w-8 h-8 ${isDragActive ? "text-primary" : "text-muted-foreground"}`} />
                )}
              </div>
              <div>
                <p className="text-lg font-semibold">
                  {isDragActive ? "Drop your CSV files here" : "Drag & drop CSV files here"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">or click to browse files</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="px-2 py-1 bg-muted rounded">CSV</span>
                <span>Max 50MB per file</span>
              </div>
              {!isDragActive && !isUploading && (
                <Button variant="outline" size="sm" className="mt-2">Browse Files</Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {results.map((result, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                <FileSpreadsheet className="w-5 h-5 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{result.filename}</p>
                  {result.message && (
                    <p className="text-xs text-muted-foreground mt-0.5">{result.message}</p>
                  )}
                </div>
                <div className="shrink-0">
                  {result.status === "uploading" && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
                  {result.status === "success" && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                  {result.status === "error" && <XCircle className="w-5 h-5 text-destructive" />}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {datasets && datasets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>All Uploads</CardTitle>
            <CardDescription>{datasets.length} dataset{datasets.length !== 1 ? "s" : ""} uploaded</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {[...datasets]
                .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
                .map((ds) => (
                  <div key={ds.id} className="py-3 flex items-center gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{ds.filename}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(ds.uploadedAt).toLocaleString()} · {ds.totalRows.toLocaleString()} rows · {ds.totalColumns} columns
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

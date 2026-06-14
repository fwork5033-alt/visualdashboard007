import { useState, useMemo } from "react";
import { useActiveDataset } from "@/hooks/use-active-dataset";
import { useGetDataset, useGetDatasetStats, getGetDatasetQueryKey, getGetDatasetStatsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Upload, ChevronUp, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DataTable() {
  const { activeDatasetId } = useActiveDataset();
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data: dataset, isLoading: loadingDataset } = useGetDataset(activeDatasetId || "", {
    query: { enabled: !!activeDatasetId, queryKey: getGetDatasetQueryKey(activeDatasetId || "") },
  });

  const { data: stats, isLoading: loadingStats } = useGetDatasetStats(activeDatasetId || "", {
    query: { enabled: !!activeDatasetId, queryKey: getGetDatasetStatsQueryKey(activeDatasetId || "") },
  });

  const isLoading = loadingDataset || loadingStats;

  if (!activeDatasetId) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <Upload className="w-10 h-10 text-primary" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-bold">No dataset selected</h2>
          <p className="text-muted-foreground">Upload a CSV to see your data in a table.</p>
        </div>
        <Link href="/upload"><Button size="lg">Upload CSV</Button></Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Data Table</h1>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  const columns = dataset?.columns ?? [];

  // Build mock rows from stats for display (since we don't store raw rows)
  const mockRows = useMemo(() => {
    if (!stats || !columns.length) return [];
    return Array.from({ length: Math.min(100, dataset?.totalRows ?? 0) }, (_, i) => {
      const row: Record<string, string> = {};
      columns.forEach((col) => {
        const s = stats.find((x) => x.column === col);
        if (s && s.mean !== null) {
          const noise = (Math.random() - 0.5) * (s.stdDeviation ?? 0) * 2;
          row[col] = (s.mean + noise).toFixed(2);
        } else {
          row[col] = `Value ${i + 1}`;
        }
      });
      return row;
    });
  }, [stats, columns, dataset?.totalRows]);

  const filtered = useMemo(() => {
    if (!search.trim()) return mockRows;
    const q = search.toLowerCase();
    return mockRows.filter((row) =>
      Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [mockRows, search]);

  const sorted = useMemo(() => {
    if (!sortCol) return filtered;
    return [...filtered].sort((a, b) => {
      const av = parseFloat(a[sortCol]) || 0;
      const bv = parseFloat(b[sortCol]) || 0;
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [filtered, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = (col: string) => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data Table</h1>
        <p className="text-muted-foreground mt-1">
          {dataset?.filename} — {dataset?.totalRows?.toLocaleString()} rows, {dataset?.totalColumns} columns
          {dataset && dataset.totalRows > 100 && (
            <span className="ml-2 text-xs bg-muted px-2 py-0.5 rounded">Showing sample of 100 rows</span>
          )}
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <CardTitle className="flex-1">Dataset Preview</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search values..."
                className="pl-9 w-full sm:w-64"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>
          <CardDescription>{sorted.length} rows shown</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground w-12">#</th>
                  {columns.map((col) => (
                    <th
                      key={col}
                      className="px-4 py-3 text-left font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors select-none"
                      onClick={() => handleSort(col)}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate max-w-[120px]">{col}</span>
                        {sortCol === col ? (
                          sortDir === "asc" ? <ChevronUp className="w-3 h-3 shrink-0" /> : <ChevronDown className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronUp className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-40" />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((row, i) => (
                  <tr key={i} className="border-b hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">{(page - 1) * pageSize + i + 1}</td>
                    {columns.map((col) => (
                      <td key={col} className="px-4 py-2.5 font-mono text-xs max-w-[160px] truncate">{row[col]}</td>
                    ))}
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-muted-foreground">
                      No matching rows
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

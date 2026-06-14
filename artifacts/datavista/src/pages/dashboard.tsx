import { useEffect } from "react";
import { useActiveDataset } from "@/hooks/use-active-dataset";
import { useGetDataset, useListDatasets, getGetDatasetQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Upload, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { activeDatasetId, setActiveDatasetId } = useActiveDataset();
  const { data: datasets, isLoading: isLoadingList } = useListDatasets();

  // Auto-select the most recent dataset if none is active
  useEffect(() => {
    if (!activeDatasetId && datasets && datasets.length > 0) {
      const recent = [...datasets].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      setActiveDatasetId(recent[0].id);
    }
  }, [activeDatasetId, datasets, setActiveDatasetId]);

  const { data: activeDataset, isLoading: isLoadingDataset } = useGetDataset(
    activeDatasetId || "", 
    { query: { enabled: !!activeDatasetId, queryKey: getGetDatasetQueryKey(activeDatasetId || "") } }
  );

  if (isLoadingList || (activeDatasetId && isLoadingDataset)) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-12 w-full" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  if (!activeDataset) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <FileSpreadsheet className="w-10 h-10 text-primary" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-bold">No dataset uploaded yet</h2>
          <p className="text-muted-foreground">
            Upload your first CSV file to instantly generate analytics, charts, and statistical insights.
          </p>
        </div>
        <Link href="/upload">
          <Button size="lg" className="gap-2">
            <Upload className="w-4 h-4" />
            Upload CSV Data
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Overview of <span className="font-medium text-foreground">{activeDataset.filename}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/charts">
            <Button variant="outline">View All Charts</Button>
          </Link>
          <Link href="/data-table">
            <Button variant="outline">View Data Table</Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Rows" value={activeDataset.totalRows.toLocaleString()} />
        <StatCard title="Total Columns" value={activeDataset.totalColumns.toLocaleString()} />
        <StatCard title="Missing Values" value={`${activeDataset.missingValuesPct.toFixed(1)}%`} />
        <StatCard title="Avg Value" value={activeDataset.average.toFixed(2)} />
        <StatCard title="Std Deviation" value={activeDataset.stdDeviation.toFixed(2)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dataset Snapshot</CardTitle>
              <CardDescription>A brief look at the latest uploaded data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center border border-dashed rounded-md bg-muted/20">
                <p className="text-sm text-muted-foreground">Chart preview available in the Charts section</p>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Uploads</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {datasets?.slice(0, 5).map(ds => (
                <div 
                  key={ds.id} 
                  className={`p-3 rounded-md border flex items-center justify-between cursor-pointer transition-colors ${
                    ds.id === activeDatasetId ? 'bg-primary/5 border-primary/20' : 'hover:bg-muted'
                  }`}
                  onClick={() => setActiveDatasetId(ds.id)}
                >
                  <div className="overflow-hidden">
                    <p className="text-sm font-medium truncate">{ds.filename}</p>
                    <p className="text-xs text-muted-foreground">{new Date(ds.uploadedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-xs font-medium text-muted-foreground whitespace-nowrap ml-4">
                    {ds.totalRows} rows
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string, value: string | number }) {
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm font-medium text-muted-foreground mb-2">{title}</p>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}

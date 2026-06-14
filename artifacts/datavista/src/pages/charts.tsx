import { useActiveDataset } from "@/hooks/use-active-dataset";
import {
  useGetDatasetCharts,
  getGetDatasetChartsQueryKey,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = ["#3b82f6", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444"];

export default function Charts() {
  const { activeDatasetId } = useActiveDataset();
  const { data: charts, isLoading } = useGetDatasetCharts(activeDatasetId || "", {
    query: {
      enabled: !!activeDatasetId,
      queryKey: getGetDatasetChartsQueryKey(activeDatasetId || ""),
    },
  });

  if (!activeDatasetId) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <Upload className="w-10 h-10 text-primary" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-2xl font-bold">No dataset selected</h2>
          <p className="text-muted-foreground">Upload a CSV file to visualize your data as charts.</p>
        </div>
        <Link href="/upload">
          <Button size="lg">Upload CSV</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Charts</h1>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
              <CardContent><Skeleton className="h-64 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!charts) return null;

  const lineData = charts.lineChart.labels.map((label, i) => {
    const point: Record<string, string | number> = { label };
    charts.lineChart.series.forEach((s) => { point[s.name] = s.data[i] ?? 0; });
    return point;
  });

  const barData = charts.barChart.labels.map((label, i) => {
    const point: Record<string, string | number> = { label };
    charts.barChart.series.forEach((s) => { point[s.name] = s.data[i] ?? 0; });
    return point;
  });

  const pieData = charts.pieChart.labels.map((label, i) => ({
    name: label,
    value: charts.pieChart.values[i] ?? 0,
  }));

  const histData = charts.histogram.buckets.map((bucket, i) => ({
    bucket,
    count: charts.histogram.counts[i] ?? 0,
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Charts</h1>
        <p className="text-muted-foreground mt-1">Visual breakdown of your dataset</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Line Chart</CardTitle>
          </CardHeader>
          <CardContent>
            {lineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={lineData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                  {charts.lineChart.series.map((s, i) => (
                    <Line key={s.name} type="monotone" dataKey={s.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Bar Chart</CardTitle>
          </CardHeader>
          <CardContent>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={barData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                  {charts.barChart.series.map((s, i) => (
                    <Bar key={s.name} dataKey={s.name} fill={COLORS[i % COLORS.length]} radius={[3, 3, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Pie Chart</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 && pieData.some((d) => d.value > 0) ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Histogram */}
        <Card>
          <CardHeader>
            <CardTitle>Histogram</CardTitle>
          </CardHeader>
          <CardContent>
            {histData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={histData} margin={{ top: 5, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="count" fill={COLORS[2]} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Correlation Heatmap */}
      {charts.correlationHeatmap.columns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Correlation Heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <CorrelationHeatmap
              columns={charts.correlationHeatmap.columns}
              matrix={charts.correlationHeatmap.matrix}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="h-64 flex items-center justify-center text-muted-foreground text-sm border border-dashed rounded-lg">
      Not enough numeric data for this chart
    </div>
  );
}

function CorrelationHeatmap({ columns, matrix }: { columns: string[]; matrix: number[][] }) {
  const getColor = (v: number) => {
    if (v >= 0.7) return "bg-blue-600 text-white";
    if (v >= 0.4) return "bg-blue-400 text-white";
    if (v >= 0.1) return "bg-blue-200 text-blue-900";
    if (v <= -0.7) return "bg-red-600 text-white";
    if (v <= -0.4) return "bg-red-400 text-white";
    if (v <= -0.1) return "bg-red-200 text-red-900";
    return "bg-muted text-muted-foreground";
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs border-separate" style={{ borderSpacing: 2 }}>
        <thead>
          <tr>
            <th className="p-2 text-left text-muted-foreground" />
            {columns.map((col) => (
              <th key={col} className="p-2 text-center font-medium text-muted-foreground max-w-[80px]">
                <div className="truncate">{col}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={columns[i]}>
              <td className="p-2 font-medium text-muted-foreground max-w-[80px]">
                <div className="truncate">{columns[i]}</div>
              </td>
              {row.map((val, j) => (
                <td key={j} className={`p-2 text-center rounded font-mono font-bold transition-colors ${getColor(val)}`}>
                  {val.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Strong positive</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-200 inline-block" /> Weak positive</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-muted inline-block" /> No correlation</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-200 inline-block" /> Weak negative</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-600 inline-block" /> Strong negative</span>
      </div>
    </div>
  );
}

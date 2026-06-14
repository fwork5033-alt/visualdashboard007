import { useActiveDataset } from "@/hooks/use-active-dataset";
import { useGetDatasetStats, getGetDatasetStatsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Analysis() {
  const { activeDatasetId } = useActiveDataset();
  const { data: stats, isLoading } = useGetDatasetStats(activeDatasetId || "", {
    query: {
      enabled: !!activeDatasetId,
      queryKey: getGetDatasetStatsQueryKey(activeDatasetId || ""),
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
          <p className="text-muted-foreground">Upload a CSV to see statistical analysis.</p>
        </div>
        <Link href="/upload"><Button size="lg">Upload CSV</Button></Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Analysis</h1>
        <Skeleton className="h-[400px] w-full rounded-xl" />
      </div>
    );
  }

  const fmt = (v: number | null) => (v === null ? "—" : v.toFixed(2));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Statistical Analysis</h1>
        <p className="text-muted-foreground mt-1">Summary statistics for each column in your dataset</p>
      </div>

      {/* Statistical Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle>Summary Statistics</CardTitle>
          <CardDescription>Per-column breakdown of key statistical measures</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  {["Column", "Mean", "Median", "Mode", "Std Deviation", "Min", "Max", "Missing %"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats?.map((s) => (
                  <tr key={s.column} className="border-b hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-medium max-w-[140px] truncate">{s.column}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.mean)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.median)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.mode)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.stdDeviation)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.min)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{fmt(s.max)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                        s.missingPct > 5 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                        s.missingPct > 0 ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      }`}>
                        {s.missingPct.toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                ))}
                {(!stats || stats.length === 0) && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">No data available</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Correlation Coefficient Formula */}
      <Card>
        <CardHeader>
          <CardTitle>Pearson Correlation Coefficient</CardTitle>
          <CardDescription>Formula used to compute column correlations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1">
              <div className="bg-muted/40 border rounded-xl p-6 text-center">
                <div className="font-serif text-lg leading-relaxed text-foreground">
                  <div className="mb-2 text-sm font-sans font-medium text-muted-foreground uppercase tracking-wide">Formula</div>
                  <div className="flex items-center justify-center gap-2 text-xl font-medium">
                    <span className="italic">r</span>
                    <span className="mx-2">=</span>
                    <div className="inline-flex flex-col items-center">
                      <div className="border-b-2 border-foreground pb-1 mb-1 px-2">
                        <span>n</span>
                        <span className="mx-0.5">Σ</span>
                        <span className="italic">xy</span>
                        <span className="mx-2">−</span>
                        <span>(Σ</span>
                        <span className="italic">x</span>
                        <span>)(Σ</span>
                        <span className="italic">y</span>
                        <span>)</span>
                      </div>
                      <div className="flex items-center gap-1 px-2">
                        <span>√</span>
                        <span className="border-t border-foreground px-1">
                          <span>[</span>
                          <span>n</span>
                          <span>Σ</span>
                          <span className="italic">x</span>
                          <sup>2</sup>
                          <span>−(Σ</span>
                          <span className="italic">x</span>
                          <span>)</span>
                          <sup>2</sup>
                          <span>]</span>
                          <span className="mx-1">[</span>
                          <span>n</span>
                          <span>Σ</span>
                          <span className="italic">y</span>
                          <sup>2</sup>
                          <span>−(Σ</span>
                          <span className="italic">y</span>
                          <span>)</span>
                          <sup>2</sup>
                          <span>]</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-3">Variable Definitions</h3>
                <div className="space-y-2">
                  {[
                    { sym: "r", def: "Correlation coefficient (ranges from -1 to 1)" },
                    { sym: "n", def: "Number of observations" },
                    { sym: "Σxy", def: "Sum of the products of corresponding x and y values" },
                    { sym: "Σx", def: "Sum of all x values" },
                    { sym: "Σy", def: "Sum of all y values" },
                    { sym: "Σx²", def: "Sum of squares of all x values" },
                    { sym: "Σy²", def: "Sum of squares of all y values" },
                  ].map(({ sym, def }) => (
                    <div key={sym} className="flex gap-3 text-sm">
                      <span className="font-mono font-bold text-primary w-12 shrink-0">{sym}</span>
                      <span className="text-muted-foreground">{def}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-3">Interpretation</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p><span className="font-semibold text-foreground">r close to +1:</span> Strong positive correlation</p>
                  <p><span className="font-semibold text-foreground">r close to -1:</span> Strong negative correlation</p>
                  <p><span className="font-semibold text-foreground">r close to 0:</span> Little to no correlation</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

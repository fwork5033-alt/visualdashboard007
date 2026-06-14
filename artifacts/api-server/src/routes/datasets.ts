import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { db, datasetsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListDatasetsResponse,
  GetDatasetResponse,
  GetDatasetStatsResponse,
  GetDatasetChartsResponse,
  GetDatasetParams,
  DeleteDatasetParams,
  GetDatasetStatsParams,
  GetDatasetChartsParams,
} from "@workspace/api-zod";
import {
  parseCSV,
  computeColumnStats,
  computeOverallStats,
  computeChartData,
} from "../lib/csv-analyzer";

const router: IRouter = Router();

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const id = crypto.randomUUID();
    const ext = path.extname(file.originalname);
    cb(null, `${id}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "text/csv" || path.extname(file.originalname).toLowerCase() === ".csv") {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are allowed"));
    }
  },
});

router.get("/datasets", async (req, res): Promise<void> => {
  const datasets = await db
    .select()
    .from(datasetsTable)
    .orderBy(datasetsTable.uploadedAt);

  res.json(
    ListDatasetsResponse.parse(
      datasets.map((d) => ({
        id: d.id,
        filename: d.originalName,
        uploadedAt: d.uploadedAt.toISOString(),
        totalRows: d.totalRows,
        totalColumns: d.totalColumns,
      }))
    )
  );
});

router.post("/datasets/upload", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ error: "No CSV file provided" });
    return;
  }

  try {
    const { headers, rows } = parseCSV(req.file.path);
    const colStats = computeColumnStats(rows, headers);
    const overall = computeOverallStats(rows, headers);
    const id = path.basename(req.file.filename, path.extname(req.file.filename));

    const [dataset] = await db
      .insert(datasetsTable)
      .values({
        id,
        filename: req.file.filename,
        originalName: req.file.originalname,
        totalRows: rows.length,
        totalColumns: headers.length,
        missingValuesPct: overall.missingValuesPct,
        average: overall.average,
        stdDeviation: overall.stdDeviation,
        columns: headers,
        storagePath: req.file.path,
      })
      .returning();

    req.log.info({ id, rows: rows.length, cols: headers.length }, "Dataset uploaded");

    res.status(201).json(
      GetDatasetResponse.parse({
        id: dataset.id,
        filename: dataset.originalName,
        uploadedAt: dataset.uploadedAt.toISOString(),
        totalRows: dataset.totalRows,
        totalColumns: dataset.totalColumns,
        missingValuesPct: dataset.missingValuesPct,
        average: dataset.average,
        stdDeviation: dataset.stdDeviation,
        columns: dataset.columns,
      })
    );
  } catch (err) {
    req.log.error({ err }, "Failed to parse CSV");
    fs.unlinkSync(req.file.path);
    res.status(400).json({ error: "Failed to parse CSV file" });
  }
});

router.get("/datasets/:id", async (req, res): Promise<void> => {
  const params = GetDatasetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [dataset] = await db
    .select()
    .from(datasetsTable)
    .where(eq(datasetsTable.id, params.data.id));

  if (!dataset) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }

  res.json(
    GetDatasetResponse.parse({
      id: dataset.id,
      filename: dataset.originalName,
      uploadedAt: dataset.uploadedAt.toISOString(),
      totalRows: dataset.totalRows,
      totalColumns: dataset.totalColumns,
      missingValuesPct: dataset.missingValuesPct,
      average: dataset.average,
      stdDeviation: dataset.stdDeviation,
      columns: dataset.columns,
    })
  );
});

router.delete("/datasets/:id", async (req, res): Promise<void> => {
  const params = DeleteDatasetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [dataset] = await db
    .delete(datasetsTable)
    .where(eq(datasetsTable.id, params.data.id))
    .returning();

  if (!dataset) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }

  try {
    if (fs.existsSync(dataset.storagePath)) {
      fs.unlinkSync(dataset.storagePath);
    }
  } catch {
    // ignore file deletion errors
  }

  res.sendStatus(204);
});

router.get("/datasets/:id/stats", async (req, res): Promise<void> => {
  const params = GetDatasetStatsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [dataset] = await db
    .select()
    .from(datasetsTable)
    .where(eq(datasetsTable.id, params.data.id));

  if (!dataset) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }

  const { rows } = parseCSV(dataset.storagePath);
  const stats = computeColumnStats(rows, dataset.columns);

  res.json(GetDatasetStatsResponse.parse(stats));
});

router.get("/datasets/:id/charts", async (req, res): Promise<void> => {
  const params = GetDatasetChartsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [dataset] = await db
    .select()
    .from(datasetsTable)
    .where(eq(datasetsTable.id, params.data.id));

  if (!dataset) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }

  const { rows } = parseCSV(dataset.storagePath);
  const chartData = computeChartData(rows, dataset.columns);

  res.json(GetDatasetChartsResponse.parse(chartData));
});

export default router;

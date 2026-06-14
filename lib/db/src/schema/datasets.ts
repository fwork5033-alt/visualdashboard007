import { pgTable, text, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const datasetsTable = pgTable("datasets", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).defaultNow().notNull(),
  totalRows: integer("total_rows").notNull(),
  totalColumns: integer("total_columns").notNull(),
  missingValuesPct: real("missing_values_pct").notNull().default(0),
  average: real("average").notNull().default(0),
  stdDeviation: real("std_deviation").notNull().default(0),
  columns: text("columns").array().notNull(),
  storagePath: text("storage_path").notNull(),
});

export const insertDatasetSchema = createInsertSchema(datasetsTable).omit({ uploadedAt: true });
export type InsertDataset = z.infer<typeof insertDatasetSchema>;
export type Dataset = typeof datasetsTable.$inferSelect;

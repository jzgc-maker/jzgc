import { pgTable, serial, timestamp, varchar, numeric, text, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const performanceRecords = pgTable(
  "performance_records",
  {
    id: serial().primaryKey(),
    batch_id: varchar("batch_id", { length: 36 }).notNull(),
    business_division: varchar("business_division", { length: 255 }),
    implementation_dept: varchar("implementation_dept", { length: 255 }),
    contract_name: text("contract_name"),
    contract_amount: numeric("contract_amount", { precision: 15, scale: 2 }),
    project_investment_amount: numeric("project_investment_amount", { precision: 15, scale: 2 }),
    service_content: text("service_content"),
    project_category: varchar("project_category", { length: 255 }),
    project_region: varchar("project_region", { length: 255 }),
    project_county: varchar("project_county", { length: 255 }),
    client_unit: varchar("client_unit", { length: 255 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("perf_batch_id_idx").on(table.batch_id),
    index("perf_business_division_idx").on(table.business_division),
    index("perf_implementation_dept_idx").on(table.implementation_dept),
    index("perf_project_region_idx").on(table.project_region),
    index("perf_project_county_idx").on(table.project_county),
    index("perf_client_unit_idx").on(table.client_unit),
    index("perf_project_category_idx").on(table.project_category),
    index("perf_created_at_idx").on(table.created_at),
  ]
);

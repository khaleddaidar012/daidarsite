import type {Env} from './store'
export async function ensureProjectPayments(env:Env){
 await env.DB!.prepare(`CREATE TABLE IF NOT EXISTS work_project_payments (
 id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES work_projects(id) ON DELETE CASCADE,
 amount_piasters INTEGER NOT NULL CHECK(amount_piasters>0),paid_on TEXT,note TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL
 )`).run()
 await env.DB!.prepare("INSERT OR IGNORE INTO work_project_payments(id,project_id,amount_piasters,paid_on,note,created_at) SELECT 'opening-'||id,id,paid_piasters,NULL,'رصيد سابق — تاريخ الدفعة غير مسجل',created_at FROM work_projects WHERE paid_piasters>0 AND NOT EXISTS(SELECT 1 FROM work_project_payments p WHERE p.project_id=work_projects.id)").run()
}

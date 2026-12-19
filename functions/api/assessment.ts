import { publicAssessment } from '../lib/public-assessments'
import { json, type Env } from '../lib/store'
export const onRequest = async ({request,env}: {request:Request;env:Env}) => {
  if (!env.DB) return json({error:'الخدمة غير جاهزة'},503)
  try { return await publicAssessment(request,env.DB) } catch { return json({error:'تعذر إكمال الطلب'},500) }
}

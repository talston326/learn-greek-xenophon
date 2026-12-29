import {authenticatedCourseUser} from "./_shared/admin-access.mts";
import {createDatabaseClient,getConnectionString} from "./_shared/course-auth.mts";
import {localReceipt,readAwards,saveReceipts} from "./_shared/awards.mts";

const respond = (body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export default async (request:Request) => {
  if (request.method !== "POST") return respond({error:"Method not allowed."},405);
  const body = await request.json().catch(()=>null);
  if (!body?.email || !body.password || !Array.isArray(body.receipts) || body.receipts.length > 100)
    return respond({error:"Invalid award request."},400);
  const receipts = body.receipts.map(localReceipt);
  if (receipts.includes(null)) return respond({error:"Invalid practice receipt."},400);
  const connection = getConnectionString();
  if (!connection) return respond({error:"Awards unavailable."},503);
  const client=createDatabaseClient(connection);
  try {
    await client.connect();
    const user=await authenticatedCourseUser(client,body.email,body.password);
    if (!user) return respond({error:"Please sign in again to sync awards."},401);
    await saveReceipts(client,user.id,user.course_id,receipts);
    return respond(await readAwards(client,user.id,user.course_id));
  } catch {
    return respond({error:"Could not sync awards."},503);
  } finally { await client.end(); }
};
export const config = { path:"/api/awards", method:"POST" };

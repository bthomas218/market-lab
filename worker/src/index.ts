import {Hono} from "hono";
import {analyse,validateAnalyst} from "./orchestration/analyst.ts";
import {route,chatRoute} from "./routes/tutor.ts";
const app=new Hono();
app.get("/api/health",c=>c.json({ok:true}));
app.route("/api/tutor",route);
app.route("/api/analyst",chatRoute("Analyst",validateAnalyst,analyse));
export default app;

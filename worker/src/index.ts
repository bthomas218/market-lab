import {Hono} from "hono";
import {route} from "./routes/tutor.ts";
const app=new Hono();
app.get("/api/health",c=>c.json({ok:true}));
app.route("/api/tutor",route);
export default app;

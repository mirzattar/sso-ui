/// <reference path="../worker-configuration.d.ts" />
import { Hono } from "hono"
import Root from "./root.html" with { type: "text" }
import { redirectToSso, ssoCallback } from "./sso"

const app = new Hono<{ Bindings: CloudflareBindings }>()

app.get("/", c => c.html(Root))
app.get("/login", c => redirectToSso(c))
app.get("/callback", c => ssoCallback(c))

export default app
